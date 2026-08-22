import { Contract } from "ethers";
import { config } from "./config.ts";
import { fetchPrice } from "./priceFeeds.ts";
import { toUsd } from "./currencyConverter.ts";
import { readPoolPrice } from "./poolReader.ts";

export interface TokenConfig {
  address: string;
  symbol: string;
  poolAddress: string;
  decimals: number;
}

const TICK_SPACING = 10;
const TICK_1E12 = 276324;
const TICK_1E_12 = -276324;

export function computeTicksForPrice(isToken0Oja: boolean, width = 10): { tickLower: number; tickUpper: number } {
  const centerRaw = isToken0Oja ? TICK_1E_12 : TICK_1E12;
  const center = Math.trunc(centerRaw / TICK_SPACING) * TICK_SPACING;
  const half = Math.max(TICK_SPACING, Math.trunc(width / TICK_SPACING) * TICK_SPACING);
  return { tickLower: center - half, tickUpper: center + half };
}

export async function checkAndRebalance(
  token: TokenConfig,
  pool: Contract,
  poolManager: Contract,
  usdcDecimals: number,
): Promise<void> {
  const { price, currency } = await fetchPrice(token.symbol);
  const targetUSD = await toUsd(price, currency);
  const { priceUsdPerToken, isToken0 } = await readPoolPrice(pool, token.address, token.decimals, usdcDecimals);

  const deviation = Math.abs(priceUsdPerToken - targetUSD) / targetUSD;
  console.log(
    `[${token.symbol}] pool=${priceUsdPerToken.toPrecision(6)} target=${targetUSD.toPrecision(6)} dev=${(deviation * 100).toFixed(3)}%`,
  );

  if (deviation <= config.pegDeviationThreshold) {
    return;
  }

  const { tickLower, tickUpper } = computeTicksForPrice(isToken0);
  const tx = await poolManager.rebalancePool(token.address, tickLower, tickUpper, 0, 0);
  await tx.wait();
  console.log(`[${token.symbol}] Rebalanced → ticks [${tickLower}, ${tickUpper}] tx=${tx.hash}`);
}
