import { config } from "./config.ts";

export interface PriceQuote {
  symbol: string;
  price: number;
  currency: "USD" | "NGN";
}

type PegTargets = {
  fxUsdNgn?: number;
  tokens: Array<{
    symbol: string;
    currency: "ngn" | "usd";
    targetUsd: number | null;
    targetNgn: number | null;
  }>;
};

let pegCache: { at: number; data: PegTargets } | null = null;

async function fetchPegTargets(): Promise<PegTargets | null> {
  if (!config.ojaApiUrl) return null;
  if (pegCache && Date.now() - pegCache.at < config.pollIntervalMs) {
    return pegCache.data;
  }
  const url = `${config.ojaApiUrl.replace(/\/$/, "")}/api/keeper/peg-targets`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Oja API ${res.status} for peg targets`);
  }
  const body = (await res.json()) as { data?: PegTargets };
  if (!body.data?.tokens) return null;
  pegCache = { at: Date.now(), data: body.data };
  return body.data;
}

export async function fetchAdminTarget(symbol: string): Promise<PriceQuote | null> {
  const data = await fetchPegTargets();
  const row = data?.tokens.find((token) => token.symbol.toUpperCase() === symbol.toUpperCase());
  if (!row) return null;
  if (row.targetUsd && Number.isFinite(row.targetUsd) && row.targetUsd > 0) {
    return { symbol: row.symbol, price: row.targetUsd, currency: "USD" };
  }
  if (row.targetNgn && Number.isFinite(row.targetNgn) && row.targetNgn > 0) {
    return { symbol: row.symbol, price: row.targetNgn, currency: "NGN" };
  }
  return null;
}

export async function fetchPrice(symbol: string): Promise<PriceQuote> {
  const admin = await fetchAdminTarget(symbol).catch(() => null);
  if (admin) return admin;

  const url = `${config.priceServerUrl.replace(/\/$/, "")}/api/prices/${encodeURIComponent(symbol)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Price server ${res.status} for ${symbol}`);
  }
  const data = (await res.json()) as { symbol?: string; price: number; currency: "USD" | "NGN" };
  return {
    symbol: data.symbol || symbol,
    price: Number(data.price),
    currency: data.currency,
  };
}

export async function fetchUSDNGNRate(): Promise<number> {
  const peg = await fetchPegTargets().catch(() => null);
  if (peg?.fxUsdNgn && peg.fxUsdNgn > 0) return peg.fxUsdNgn;

  const res = await fetch(config.usdNgnRateUrl);
  if (!res.ok) {
    throw new Error(`FX server ${res.status}`);
  }
  const data = (await res.json()) as { rate?: number; usdNgn?: number };
  const rate = Number(data.rate ?? data.usdNgn);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error("Invalid USD/NGN rate");
  }
  return rate;
}
