import { isAddress, type Address } from "viem";
import { db, tokensTable, type DbToken, type TokenAssetType } from "../db";
import { AppError } from "../types/errors";
import { cashToken, chainService, readTokenBalances } from "./chain";
import { getUsdNgnRate } from "./fx";
import { toQuotedToken } from "./tokens";

const ZERO = "0x0000000000000000000000000000000000000000";

const allocationMeta: Record<TokenAssetType | "cash", { label: string; color: string }> = {
  nigerian_equities: { label: "Nigerian equities", color: "#6256e8" },
  us_equities: { label: "US equities", color: "#aaa0ff" },
  fixed_income: { label: "Fixed income", color: "#d8b878" },
  real_world_assets: { label: "Real-world assets", color: "#8075ef" },
  cash: { label: "Cash", color: "#e4e1f1" },
};

export type WalletHolding = {
  tokenId: string;
  name: string;
  symbol: string;
  logoUrl: string | null;
  currency: "ngn" | "usd";
  assetType: TokenAssetType;
  category: string | null;
  description: string | null;
  tokenAddress: string;
  decimals: number;
  balance: number;
  balanceRaw: string;
  priceUsd: number | null;
  priceNgn: number | null;
  valueUsd: number;
  valueNgn: number;
};

export type WalletSnapshot = {
  wallet: string | null;
  chainId: number;
  fxUsdNgn: number;
  fxSource: string;
  fxFetchedAt: string;
  usdcSpender: string | null;
  factoryAddress: string | null;
  cash: {
    symbol: string;
    name: string;
    address: string;
    decimals: number;
    kind: "mock" | "native";
    balance: number;
    balanceRaw: string;
    valueUsd: number;
    valueNgn: number;
  };
  holdings: WalletHolding[];
  allocation: Array<{
    key: string;
    label: string;
    color: string;
    valueUsd: number;
    valueNgn: number;
    pct: number;
  }>;
  totals: { usd: number; ngn: number };
  unrecognized: string[];
};

function investSpender(): string | null {
  try {
    const address = chainService.adminAddress();
    return address && address !== ZERO ? address : null;
  } catch {
    return null;
  }
}

function asAddress(value: string): Address | null {
  return isAddress(value) ? (value as Address) : null;
}

function roundMoney(value: number, digits = 6) {
  if (!Number.isFinite(value) || value === 0) return 0;
  return Number(value.toFixed(digits));
}

function emptyCash() {
  const cash = cashToken();
  return {
    symbol: cash.symbol,
    name: cash.name,
    address: cash.address,
    decimals: cash.decimals,
    kind: cash.kind,
    balance: 0,
    balanceRaw: "0",
    valueUsd: 0,
    valueNgn: 0,
  };
}

function buildAllocation(
  holdings: WalletHolding[],
  cashValueUsd: number,
  cashValueNgn: number,
) {
  const buckets = new Map<
    string,
    { key: string; label: string; color: string; valueUsd: number; valueNgn: number }
  >();
  const add = (key: TokenAssetType | "cash", valueUsd: number, valueNgn: number) => {
    if (valueUsd <= 0 && valueNgn <= 0) return;
    const meta = allocationMeta[key];
    const current = buckets.get(key) ?? {
      key,
      label: meta.label,
      color: meta.color,
      valueUsd: 0,
      valueNgn: 0,
    };
    current.valueUsd += valueUsd;
    current.valueNgn += valueNgn;
    buckets.set(key, current);
  };

  for (const holding of holdings) {
    add(holding.assetType, holding.valueUsd, holding.valueNgn);
  }
  add("cash", cashValueUsd, cashValueNgn);

  const totalUsd = [...buckets.values()].reduce((sum, item) => sum + item.valueUsd, 0);
  return [...buckets.values()].map((item) => ({
    ...item,
    valueUsd: roundMoney(item.valueUsd, 2),
    valueNgn: roundMoney(item.valueNgn, 2),
    pct: totalUsd > 0 ? roundMoney((item.valueUsd / totalUsd) * 100, 1) : 0,
  }));
}

export const walletService = {
  snapshot: async (wallet: string | null | undefined, filterAddresses?: string[]): Promise<WalletSnapshot> => {
    const fx = await getUsdNgnRate();
    const cash = cashToken();
    const owner = wallet ? asAddress(wallet) : null;
    const requested = (filterAddresses ?? [])
      .map((value) => value.trim())
      .filter((value) => isAddress(value));
    const requestedSet = new Set(requested.map((value) => value.toLowerCase()));
    const filtering = filterAddresses !== undefined;

    const rows = (await db.select().from(tokensTable)).filter(
      (row): row is DbToken & { tokenAddress: string } =>
        Boolean(row.tokenAddress && row.tokenAddress.toLowerCase() !== ZERO),
    );

    const listed = filtering
      ? rows.filter((row) => requestedSet.has(row.tokenAddress.toLowerCase()))
      : rows;

    const known = new Set([
      cash.address.toLowerCase(),
      ...rows.map((row) => row.tokenAddress.toLowerCase()),
    ]);
    const unrecognized = requested.filter((address) => !known.has(address.toLowerCase()));
    const includeCash = !filtering || requestedSet.has(cash.address.toLowerCase());

    const empty: WalletSnapshot = {
      wallet: owner,
      chainId: chainService.chainId,
      fxUsdNgn: fx.rate,
      fxSource: fx.source,
      fxFetchedAt: fx.fetchedAt,
      usdcSpender: investSpender(),
      factoryAddress: chainService.factory !== ZERO ? chainService.factory : null,
      cash: emptyCash(),
      holdings: [],
      allocation: [],
      totals: { usd: 0, ngn: 0 },
      unrecognized,
    };

    if (!owner) return empty;

    const balanceTargets = [
      ...(includeCash ? [{ address: cash.address, decimals: cash.decimals }] : []),
      ...listed.map((row) => ({
        address: row.tokenAddress as Address,
        decimals: row.decimals || 18,
      })),
    ];
    let balances;
    try {
      balances = await readTokenBalances(owner, balanceTargets);
    } catch (error) {
      throw new AppError(
        error instanceof Error ? error.message : "Could not read wallet balances",
        "CHAIN_ERROR",
        502,
      );
    }
    const byAddress = new Map(balances.map((item) => [item.address.toLowerCase(), item]));

    const cashBalance = includeCash ? byAddress.get(cash.address.toLowerCase()) : undefined;
    const cashHuman = cashBalance?.human ?? 0;
    const cashRow = {
      symbol: cash.symbol,
      name: cash.name,
      address: cash.address,
      decimals: cash.decimals,
      kind: cash.kind,
      balance: roundMoney(cashHuman, 6),
      balanceRaw: cashBalance?.raw.toString() ?? "0",
      valueUsd: roundMoney(cashHuman, 6),
      valueNgn: roundMoney(cashHuman * fx.rate, 2),
    };

    const heldRows = listed.filter(
      (row) => (byAddress.get(row.tokenAddress.toLowerCase())?.human ?? 0) > 0,
    );
    const quoted = await Promise.all(heldRows.map((row) => toQuotedToken(row, false)));
    const holdings: WalletHolding[] = quoted.map((token, index) => {
      const row = heldRows[index]!;
      const balance = byAddress.get(row.tokenAddress.toLowerCase());
      const units = balance?.human ?? 0;
      const priceUsd = token.priceUsd != null && token.priceUsd !== "" ? Number(token.priceUsd) : null;
      const priceNgn = token.priceNgn != null && token.priceNgn !== "" ? Number(token.priceNgn) : null;
      const valueUsd = priceUsd != null && Number.isFinite(priceUsd) ? units * priceUsd : 0;
      const valueNgn =
        priceNgn != null && Number.isFinite(priceNgn) ? units * priceNgn : valueUsd * fx.rate;
      return {
        tokenId: token.id,
        name: token.name,
        symbol: token.symbol,
        logoUrl: token.logoUrl,
        currency: token.currency,
        assetType: token.assetType,
        category: token.category,
        description: token.description,
        tokenAddress: token.tokenAddress!,
        decimals: token.decimals,
        balance: roundMoney(units, 8),
        balanceRaw: balance?.raw.toString() ?? "0",
        priceUsd: priceUsd != null && Number.isFinite(priceUsd) ? priceUsd : null,
        priceNgn: priceNgn != null && Number.isFinite(priceNgn) ? priceNgn : null,
        valueUsd: roundMoney(valueUsd, 6),
        valueNgn: roundMoney(valueNgn, 2),
      };
    });

    const totalsUsd = holdings.reduce((sum, item) => sum + item.valueUsd, 0) + cashRow.valueUsd;
    const totalsNgn = holdings.reduce((sum, item) => sum + item.valueNgn, 0) + cashRow.valueNgn;

    return {
      wallet: owner,
      chainId: chainService.chainId,
      fxUsdNgn: fx.rate,
      fxSource: fx.source,
      fxFetchedAt: fx.fetchedAt,
      usdcSpender: investSpender(),
      factoryAddress: chainService.factory !== ZERO ? chainService.factory : null,
      cash: cashRow,
      holdings,
      allocation: buildAllocation(holdings, cashRow.valueUsd, cashRow.valueNgn),
      totals: { usd: roundMoney(totalsUsd, 2), ngn: roundMoney(totalsNgn, 2) },
      unrecognized,
    };
  },
};
