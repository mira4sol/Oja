import { env } from "../utils/env";
import { logger } from "../lib/logger";

const CACHE_MS = 15 * 60 * 1000;
const FETCH_MS = 8_000;

export type UsdNgnQuote = {
  rate: number;
  source: string;
  fetchedAt: string;
};

let cache: { quote: UsdNgnQuote; cachedAt: number } | null = null;

function asPositiveRate(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 100 || n > 10_000) return null;
  return n;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_MS),
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json();
}

async function fromExchangeRateApi(): Promise<UsdNgnQuote | null> {
  const payload = (await fetchJson("https://open.er-api.com/v6/latest/USD")) as {
    result?: string;
    rates?: { NGN?: number };
  };
  const rate = asPositiveRate(payload?.rates?.NGN);
  if (payload?.result !== "success" || rate == null) return null;
  return { rate, source: "ExchangeRate-API", fetchedAt: new Date().toISOString() };
}

async function fromCurrencyApi(): Promise<UsdNgnQuote | null> {
  const payload = (await fetchJson(
    "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
  )) as { usd?: { ngn?: number } };
  const rate = asPositiveRate(payload?.usd?.ngn);
  if (rate == null) return null;
  return { rate, source: "currency-api", fetchedAt: new Date().toISOString() };
}

function fallbackQuote(): UsdNgnQuote {
  return {
    rate: env.USD_NGN_RATE,
    source: "configured fallback",
    fetchedAt: new Date().toISOString(),
  };
}

export async function getUsdNgnRate(): Promise<UsdNgnQuote> {
  if (cache && Date.now() - cache.cachedAt < CACHE_MS) {
    return cache.quote;
  }

  const sources = [fromExchangeRateApi, fromCurrencyApi];
  for (const source of sources) {
    try {
      const quote = await source();
      if (quote) {
        cache = { quote, cachedAt: Date.now() };
        return quote;
      }
    } catch (error) {
      logger.warn({ err: error }, "USD/NGN FX source failed");
    }
  }

  const quote = fallbackQuote();
  logger.warn({ rate: quote.rate }, "Using configured USD/NGN fallback");
  cache = { quote, cachedAt: Date.now() };
  return quote;
}
