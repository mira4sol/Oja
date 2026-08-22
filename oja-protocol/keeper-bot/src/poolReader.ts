import { Contract } from "ethers";
import { POOL_ABI } from "./config.ts";

const Q96 = 2n ** 96n;

export function sqrtPriceX96ToPrice(
  sqrtPriceX96: bigint,
  decimals0: number,
  decimals1: number,
): number {
  // price = (sqrtP / 2^96)^2 * 10^(dec0 - dec1), computed in bigint to avoid Number overflow.
  const scale = 18n;
  const num = sqrtPriceX96 * sqrtPriceX96 * (10n ** (BigInt(decimals0) + scale));
  const den = Q96 * Q96 * (10n ** BigInt(decimals1));
  return Number(num / den) / 1e18;
}

export async function readPoolPrice(
  pool: Contract,
  ojaToken: string,
  ojaDecimals: number,
  usdcDecimals: number,
): Promise<{ priceUsdPerToken: number; isToken0: boolean; tick: number; sqrtPriceX96: bigint }> {
  const [token0, token1, slot0] = await Promise.all([pool.token0(), pool.token1(), pool.slot0()]);
  const sqrtPriceX96 = BigInt(slot0.sqrtPriceX96);
  const tick = Number(slot0.tick);
  const isToken0 = token0.toLowerCase() === ojaToken.toLowerCase();

  const dec0 = isToken0 ? ojaDecimals : usdcDecimals;
  const dec1 = isToken0 ? usdcDecimals : ojaDecimals;
  const token1PerToken0Human = sqrtPriceX96ToPrice(sqrtPriceX96, dec0, dec1);

  // Human USDC per 1 OjaToken
  const priceUsdPerToken = isToken0 ? token1PerToken0Human : 1 / token1PerToken0Human;

  void token1;
  return { priceUsdPerToken, isToken0, tick, sqrtPriceX96 };
}

export { POOL_ABI };
