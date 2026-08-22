import { eq } from "drizzle-orm";
import { parseUnits } from "viem";
import { db, tokensTable, type DbToken, type DbUser } from "../db";
import { AppError, ConflictError, NotFoundError, ValidationError } from "../types/errors";
import { auditService } from "./audit";
import { chainService } from "./chain";
import { getUsdNgnRate } from "./fx";
import { nativeToUsdcHuman, usdcToTokensHuman } from "./quote";

const assetTypeMap = {
  "Nigerian equities": "nigerian_equities",
  "US equities": "us_equities",
  "Fixed income": "fixed_income",
  "Real-world assets": "real_world_assets",
} as const;

export type UiAssetType = keyof typeof assetTypeMap;

export type LaunchTokenInput = {
  name: string;
  symbol: string;
  type: UiAssetType;
  category: string;
  description: string;
  imageUrl: string;
  amount: string;
  currency?: "ngn" | "usd";
  risk?: string;
  price?: string;
};

function onchainCurrency(ui: "ngn" | "usd"): "NGN" | "USD" {
  return ui === "usd" ? "USD" : "NGN";
}

function defaultCurrency(type: UiAssetType): "ngn" | "usd" {
  return type === "US equities" ? "usd" : "ngn";
}

function formatQuote(value: number, digits = 4): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return value >= 1 ? value.toFixed(Math.min(2, digits)) : value.toPrecision(digits);
}

function asQuote(value: unknown): string | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return String(n);
}

function splitTargetPrice(currency: "ngn" | "usd", priceHuman: string) {
  const value = Number(priceHuman);
  if (!Number.isFinite(value) || value <= 0) {
    throw new ValidationError("Enter a positive price for this asset.", {
      fields: { price: "Enter a positive price for this asset." },
    });
  }
  if (currency === "ngn") {
    return { priceNgn: formatQuote(value, 4), priceUsd: null as string | null };
  }
  return { priceUsd: formatQuote(value, 6), priceNgn: null as string | null };
}

/** Listed mark from the DB, with the other currency filled in via FX. */
function listedMarks(row: DbToken, fx: number) {
  const nativeNgn = row.currency === "ngn" ? Number(row.priceNgn) : NaN;
  const nativeUsd = row.currency === "usd" ? Number(row.priceUsd) : NaN;
  const targetNgn =
    Number.isFinite(nativeNgn) && nativeNgn > 0
      ? nativeNgn
      : Number.isFinite(nativeUsd) && nativeUsd > 0
        ? nativeUsd * fx
        : null;
  const targetUsd =
    Number.isFinite(nativeUsd) && nativeUsd > 0
      ? nativeUsd
      : Number.isFinite(nativeNgn) && nativeNgn > 0 && fx > 0
        ? nativeNgn / fx
        : null;
  return { targetNgn, targetUsd };
}

export function toPublicToken(row: DbToken) {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    decimals: row.decimals,
    totalSupply: row.totalSupply,
    currency: row.currency,
    assetType: row.assetType,
    category: row.category,
    description: row.description,
    logoUrl: row.logoUrl,
    status: row.status,
    priceNgn: row.priceNgn,
    priceUsd: row.priceUsd,
    tokenAddress: row.tokenAddress,
    poolAddress: row.poolAddress,
    factoryAddress: row.factoryAddress,
    chainId: row.chainId,
    launchedAt: row.launchedAt,
  };
}

async function liveQuotes(row: DbToken) {
  const { rate: fx } = await getUsdNgnRate();
  let liveUsd: string | null = null;
  let liveNgn: string | null = null;
  if (row.poolAddress && row.tokenAddress) {
    try {
      const { priceUsdPerToken } = await chainService.readPoolPrice(
        row.poolAddress as `0x${string}`,
        row.tokenAddress as `0x${string}`,
      );
      liveUsd = formatQuote(priceUsdPerToken, 6);
      liveNgn = formatQuote(priceUsdPerToken * fx, 4);
    } catch {
      liveUsd = null;
      liveNgn = null;
    }
  }
  return { liveUsd, liveNgn, fx };
}

export async function toQuotedToken(row: DbToken, includeTarget: boolean) {
  const { liveUsd, liveNgn, fx } = await liveQuotes(row);
  const listed = listedMarks(row, fx);
  return {
    ...toPublicToken(row),
    priceNgn: listed.targetNgn != null ? formatQuote(listed.targetNgn, 4) : liveNgn,
    priceUsd: listed.targetUsd != null ? formatQuote(listed.targetUsd, 6) : liveUsd,
    fxUsdNgn: fx,
    ...(includeTarget
      ? {
          targetPriceNgn: row.currency === "ngn" ? asQuote(row.priceNgn) : null,
          targetPriceUsd: row.currency === "usd" ? asQuote(row.priceUsd) : null,
          targetPriceUpdatedAt: row.priceUpdatedAt,
          livePriceNgn: liveNgn,
          livePriceUsd: liveUsd,
        }
      : {}),
  };
}

async function persistSupply(id: string, tokenAddress: `0x${string}`) {
  const supply = await chainService.readSupply(tokenAddress);
  const [updated] = await db
    .update(tokensTable)
    .set({
      totalSupply: supply.human.split(".")[0] ?? supply.human,
      totalSupplyRaw: supply.raw.toString(),
      updatedAt: new Date(),
    })
    .where(eq(tokensTable.id, id))
    .returning();
  if (!updated) throw new NotFoundError("Token not found");
  return updated;
}

export const tokensService = {
  list: async (includeTarget = false) => {
    const rows = await db.select().from(tokensTable);
    return Promise.all(rows.map((row) => toQuotedToken(row, includeTarget)));
  },

  getById: async (id: string) => {
    const [row] = await db.select().from(tokensTable).where(eq(tokensTable.id, id)).limit(1);
    if (!row) throw new NotFoundError("Token not found");
    return row;
  },

  getQuoted: async (id: string, includeTarget = false) => {
    const row = await tokensService.getById(id);
    return toQuotedToken(row, includeTarget);
  },

  listPegTargets: async () => {
    const rows = await db.select().from(tokensTable);
    const fxQuote = await getUsdNgnRate();
    const fx = fxQuote.rate;
    return {
      fxUsdNgn: fx,
      fxSource: fxQuote.source,
      tokens: rows
        .filter((row) => row.tokenAddress && (row.priceUsd || row.priceNgn))
        .map((row) => {
          const { targetNgn, targetUsd } = listedMarks(row, fx);
          return {
            symbol: row.symbol,
            currency: row.currency,
            tokenAddress: row.tokenAddress,
            targetUsd,
            targetNgn,
          };
        }),
    };
  },

  /**
   * Launch on-chain first. Only persist the off-chain row after the tx succeeds.
   */
  launch: async (input: LaunchTokenInput, actor: DbUser) => {
    const symbol = input.symbol.trim().toUpperCase();
    const currency = input.currency ?? defaultCurrency(input.type);
    const amount = input.amount.trim();
    if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      throw new ValidationError("Add the token supply to mint on-chain.", {
        fields: { amount: "Add the token supply to mint on-chain." },
      });
    }
    const target = splitTargetPrice(currency, input.price?.trim() ?? "");

    const [existing] = await db
      .select()
      .from(tokensTable)
      .where(eq(tokensTable.symbol, symbol))
      .limit(1);
    if (existing) {
      throw new ConflictError(`Symbol ${symbol} is already listed.`);
    }

    let launched;
    try {
      launched = await chainService.launchAsset({
        name: input.name.trim(),
        symbol,
        currency: onchainCurrency(currency),
        supplyHuman: amount,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "On-chain launch failed";
      const friendly = /fetch failed|HTTP request failed|viem@/i.test(message)
        ? "Monad RPC dropped the request. Wait a few seconds and try launching again."
        : message;
      throw new AppError(friendly, "CHAIN_ERROR", 502);
    }

    const [row] = await db
      .insert(tokensTable)
      .values({
        name: input.name.trim(),
        symbol,
        decimals: 18,
        totalSupply: amount.split(".")[0] ?? amount,
        totalSupplyRaw: launched.supplyRaw.toString(),
        currency,
        assetType: assetTypeMap[input.type],
        category: input.category.trim(),
        description: input.description.trim(),
        logoUrl: input.imageUrl.trim(),
        oracleSource: "none",
        status: "live",
        priceNgn: target.priceNgn,
        priceUsd: target.priceUsd,
        priceUpdatedAt: new Date(),
        chainId: chainService.chainId,
        tokenAddress: launched.token,
        poolAddress: launched.pool,
        factoryAddress: chainService.factory,
        poolFee: 500,
        launchedAt: new Date(),
        createdByUserId: actor.id,
      })
      .returning();

    await auditService.record({
      actor,
      action: "Launched asset",
      target: `${input.name.trim()} (${symbol})`,
      kind: "Assets",
      detail: `Minted ${amount} ${symbol} on-chain and listed it live.`,
      txHash: launched.txHash,
    });

    return { token: await toQuotedToken(row!, true), txHash: launched.txHash };
  },

  mint: async (id: string, to: string, amount: string, actor: DbUser) => {
    const row = await tokensService.getById(id);
    if (!row.tokenAddress) throw new ValidationError("Token is not on-chain yet.");
    let txHash;
    try {
      txHash = await chainService.mint(row.tokenAddress as `0x${string}`, to as `0x${string}`, amount);
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Mint failed", "CHAIN_ERROR", 502);
    }
    const token = await persistSupply(row.id, row.tokenAddress as `0x${string}`);
    await auditService.record({
      actor,
      action: "Minted tokens",
      target: `${row.name} (${row.symbol})`,
      kind: "Assets",
      detail: `Minted ${amount} ${row.symbol} to ${to}. Supply is now ${token.totalSupply}.`,
      txHash,
    });
    return { txHash, token: await toQuotedToken(token, true) };
  },

  burn: async (id: string, from: string, amount: string, actor: DbUser) => {
    const row = await tokensService.getById(id);
    if (!row.tokenAddress) throw new ValidationError("Token is not on-chain yet.");
    let txHash;
    try {
      txHash = await chainService.burn(row.tokenAddress as `0x${string}`, from as `0x${string}`, amount);
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Burn failed", "CHAIN_ERROR", 502);
    }
    const token = await persistSupply(row.id, row.tokenAddress as `0x${string}`);
    await auditService.record({
      actor,
      action: "Burned tokens",
      target: `${row.name} (${row.symbol})`,
      kind: "Assets",
      detail: `Burned ${amount} ${row.symbol} from ${from}. Supply is now ${token.totalSupply}.`,
      txHash,
    });
    return { txHash, token: await toQuotedToken(token, true) };
  },

  setTargetPrice: async (id: string, priceHuman: string, actor: DbUser) => {
    const row = await tokensService.getById(id);
    const target = splitTargetPrice(row.currency, priceHuman.trim());
    const [updated] = await db
      .update(tokensTable)
      .set({
        priceNgn: target.priceNgn,
        priceUsd: target.priceUsd,
        priceUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(tokensTable.id, id))
      .returning();
    if (!updated) throw new NotFoundError("Token not found");
    await auditService.record({
      actor,
      action: "Updated target price",
      target: `${row.name} (${row.symbol})`,
      kind: "Assets",
      detail:
        row.currency === "ngn"
          ? `Set keeper target to ₦${target.priceNgn}.`
          : `Set keeper target to $${target.priceUsd}.`,
    });
    return toQuotedToken(updated, true);
  },

  quoteBuy: async (id: string, nativeAmount: string) => {
    const row = await tokensService.getById(id);
    if (!row.tokenAddress) throw new ValidationError("Token is not on-chain yet.");
    const fx = await getUsdNgnRate();
    const usdcAmount = nativeToUsdcHuman(nativeAmount, row.currency, fx.rate);
    let spender = chainService.factory as string;
    try {
      spender = chainService.adminAddress();
    } catch {
      // Admin key missing — client still needs a spender address for the approve UI.
    }
    return {
      tokenId: row.id,
      symbol: row.symbol,
      currency: row.currency,
      nativeAmount,
      usdcAmount,
      tokensOut: usdcToTokensHuman(usdcAmount),
      fxUsdNgn: fx.rate,
      fxSource: fx.source,
      fxFetchedAt: fx.fetchedAt,
      usdcAddress: chainService.usdc,
      spender,
      factoryAddress: chainService.factory,
    };
  },

  swapBuy: async (id: string, nativeAmount: string, investor: string) => {
    const row = await tokensService.getById(id);
    if (!row.tokenAddress) throw new ValidationError("Token is not on-chain yet.");
    const quote = await tokensService.quoteBuy(id, nativeAmount);
    const { balance, allowanceForAdmin } = await chainService.readUsdc(investor as `0x${string}`);
    const needed = parseUnits(quote.usdcAmount, 6);
    if (balance < needed) {
      throw new ValidationError("Your USDC balance is too low for this order.", {
        fields: { amount: "Your USDC balance is too low for this order." },
      });
    }
    if (allowanceForAdmin < needed) {
      throw new AppError(
        "Approve USDC spending before investing.",
        "USDC_APPROVAL_REQUIRED",
        400,
        {
          spender: quote.spender,
          usdc: quote.usdcAddress,
          amount: needed.toString(),
        },
      );
    }
    let txHash;
    try {
      txHash = await chainService.buyWithUsdc(
        row.tokenAddress as `0x${string}`,
        quote.usdcAmount,
        investor as `0x${string}`,
      );
    } catch (error) {
      throw new AppError(error instanceof Error ? error.message : "Swap failed", "CHAIN_ERROR", 502);
    }
    return {
      txHash,
      tokenAddress: row.tokenAddress,
      poolAddress: row.poolAddress,
      ...quote,
    };
  },
};
