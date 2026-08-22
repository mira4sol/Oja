import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

loadEnv({ path: resolve(process.cwd(), ".env") });
loadEnv({ path: resolve(process.cwd(), "../.env") });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var ${name}`);
  return value;
}

export const config = {
  rpcUrl: process.env.MONAD_DEVNET_RPC_URL || process.env.MONAD_TESTNET_RPC_URL || "https://testnet-rpc.monad.xyz",
  keeperKey: required("KEEPER_PRIVATE_KEY"),
  factoryAddress: required("OJA_FACTORY_ADDRESS"),
  poolManagerAddress: required("OJA_POOL_MANAGER_ADDRESS"),
  mockUsdcAddress: process.env.MOCK_USDC_ADDRESS || "",
  ojaApiUrl: process.env.OJA_API_URL || "",
  priceServerUrl: process.env.PRICE_SERVER_URL || "http://127.0.0.1:8787",
  usdNgnRateUrl: process.env.USD_NGN_RATE_URL || "http://127.0.0.1:8787/api/rates/ngn",
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 30_000),
  pegDeviationThreshold: Number(process.env.PEG_DEVIATION_THRESHOLD || 0.005),
};

export const FACTORY_ABI = [
  "function admin() view returns (address)",
  "function keeper() view returns (address)",
  "function isAdmin(address) view returns (bool)",
  "function isKeeper(address) view returns (bool)",
  "function getAdmins() view returns (address[])",
  "function getKeepers() view returns (address[])",
  "function addAdmin(address)",
  "function removeAdmin(address)",
  "function addKeeper(address)",
  "function removeKeeper(address)",
  "function mockUSDC() view returns (address)",
  "function poolManager() view returns (address)",
  "function allTokensLength() view returns (uint256)",
  "function allTokens(uint256) view returns (address)",
  "function tokenToPool(address) view returns (address)",
  "function tokenBySymbol(string) view returns (address)",
];

export const TOKEN_ABI = [
  "function symbol() view returns (string)",
  "function currency() view returns (string)",
  "function decimals() view returns (uint8)",
];

export const POOL_ABI = [
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
];

export const POOL_MANAGER_ABI = [
  "function rebalancePool(address token, int24 newTickLower, int24 newTickUpper, uint256 amount0Desired, uint256 amount1Desired)",
  "function tokenToPositionId(address) view returns (uint256)",
  "function tokenToPool(address) view returns (address)",
];
