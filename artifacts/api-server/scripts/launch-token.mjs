/**
 * Launch an OjaToken + MockUSDC pool using the factory admin key.
 *
 *   pnpm --filter @workspace/api-server launch:token
 *   node scripts/launch-token.mjs --name "Seplat Energy" --symbol SEPLAT --supply 1000000
 *
 * Reads artifacts/api-server/.env (OJA_ADMIN_PRIVATE_KEY, OJA_FACTORY_ADDRESS).
 */
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";
import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  parseUnits,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "..", ".env"), override: true });

const { values } = parseArgs({
  options: {
    name: { type: "string", default: "Seplat Energy" },
    symbol: { type: "string", default: "SEPLAT" },
    currency: { type: "string", default: "NGN" },
    supply: { type: "string", default: "1000000" },
    seed: { type: "string" },
    type: { type: "string", default: "nigerian_equities" },
    category: { type: "string", default: "Stocks" },
    description: { type: "string", default: "Seplat Energy stocks" },
    image: { type: "string", default: "https://www.seplatenergy.com/favicon.ico" },
    persist: { type: "boolean", default: true },
  },
});

const rpcUrl = process.env.MONAD_RPC_URL || "https://testnet-rpc.monad.xyz";
const chainId = Number(process.env.MONAD_CHAIN_ID || 10143);
const factory = process.env.OJA_FACTORY_ADDRESS;
const rawKey = process.env.OJA_ADMIN_PRIVATE_KEY || process.env.PRIVATE_KEY;
if (!factory || !rawKey) {
  throw new Error("Set OJA_FACTORY_ADDRESS and OJA_ADMIN_PRIVATE_KEY in artifacts/api-server/.env");
}

const key = rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`;
const account = privateKeyToAccount(key);
const chain = defineChain({
  id: chainId,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
});

const factoryAbi = [
  {
    type: "function",
    name: "launchAsset",
    stateMutability: "nonpayable",
    inputs: [
      { name: "assetName", type: "string" },
      { name: "assetSymbol", type: "string" },
      { name: "currency", type: "string" },
      { name: "initialSupply", type: "uint256" },
      { name: "usdcSeedAmount", type: "uint256" },
      { name: "poolFee", type: "uint24" },
      { name: "initialSqrtPriceX96", type: "uint160" },
      { name: "tickLower", type: "int24" },
      { name: "tickUpper", type: "int24" },
    ],
    outputs: [
      { name: "token", type: "address" },
      { name: "pool", type: "address" },
    ],
  },
  {
    type: "function",
    name: "tokenBySymbol",
    stateMutability: "view",
    inputs: [{ name: "symbol", type: "string" }],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "tokenToPool",
    stateMutability: "view",
    inputs: [{ name: "token", type: "address" }],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "isAdmin",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "bool" }],
  },
];

const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
const wallet = createWalletClient({ account, chain, transport: http(rpcUrl) });

function formatError(error) {
  if (error instanceof BaseError) {
    const revert = error.walk((err) => err instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      return revert.reason ?? revert.shortMessage ?? error.shortMessage;
    }
    return error.shortMessage || error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

const symbol = values.symbol.trim().toUpperCase();
const currency = values.currency.trim().toUpperCase();
const supplyRaw = parseUnits(values.supply, 18);
const seedHuman =
  values.seed ?? String(Math.min(100_000, Math.max(1_000, Number(values.supply) * 0.1 || 1_000)));
const usdcSeed = parseUnits(seedHuman, 6);

console.log(`signer  ${account.address}`);
console.log(`factory ${factory}`);
console.log(`launch  ${values.name} (${symbol}) ${values.supply} @ ${currency}, seed ${seedHuman} USDC`);

const isAdmin = await publicClient.readContract({
  address: factory,
  abi: factoryAbi,
  functionName: "isAdmin",
  args: [account.address],
});
if (!isAdmin) {
  throw new Error(`${account.address} is not an admin on ${factory}`);
}

let token = await publicClient.readContract({
  address: factory,
  abi: factoryAbi,
  functionName: "tokenBySymbol",
  args: [symbol],
});

let txHash = null;
if (token === "0x0000000000000000000000000000000000000000") {
  try {
    const args = [values.name, symbol, currency, supplyRaw, usdcSeed, 500, 0n, -10, 10];
    const fallbackGas = 8_000_000n;
    const [estimatedGas, gasPrice, balance] = await Promise.all([
      publicClient
        .estimateContractGas({
          account,
          address: factory,
          abi: factoryAbi,
          functionName: "launchAsset",
          args,
        })
        .catch(() => fallbackGas),
      publicClient.getGasPrice(),
      publicClient.getBalance({ address: account.address }),
    ]);
    const padded = (estimatedGas * 130n) / 100n;
    const affordable = gasPrice > 0n ? (balance * 85n) / 100n / gasPrice : fallbackGas;
    const gas = [padded, fallbackGas, affordable].reduce(
      (min, value) => (value > 21000n && value < min ? value : min),
      fallbackGas,
    );
    console.log(`gas     ${gas} (balance ${balance} wei @ ${gasPrice})`);
    txHash = await wallet.writeContract({
      account,
      address: factory,
      abi: factoryAbi,
      functionName: "launchAsset",
      args,
      type: "legacy",
      gas,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
    if (receipt.status !== "success") {
      throw new Error(`launchAsset reverted: ${txHash}`);
    }
    token = await publicClient.readContract({
      address: factory,
      abi: factoryAbi,
      functionName: "tokenBySymbol",
      args: [symbol],
    });
  } catch (error) {
    throw new Error(formatError(error));
  }
} else {
  console.log(`symbol ${symbol} already on-chain, skipping launch`);
}

const pool = await publicClient.readContract({
  address: factory,
  abi: factoryAbi,
  functionName: "tokenToPool",
  args: [token],
});

console.log(`tx     ${txHash ?? "(existing)"}`);
console.log(`token  ${token}`);
console.log(`pool   ${pool}`);
console.log(`view   https://testnet.monadvision.com/address/${token}`);

if (values.persist && process.env.DATABASE_URL) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const existing = await client.query("select id from tokens where symbol = $1", [symbol]);
    if (existing.rowCount > 0) {
      console.log(`db     already listed as ${existing.rows[0].id}`);
    } else {
      const inserted = await client.query(
        `insert into tokens (
          name, symbol, decimals, total_supply, total_supply_raw, currency, asset_type,
          category, description, logo_url, oracle_source, status, chain_id,
          token_address, pool_address, factory_address, pool_fee, launched_at
        ) values (
          $1, $2, 18, $3, $4, $5, $6,
          $7, $8, $9, 'none', 'live', $10,
          $11, $12, $13, 500, now()
        ) returning id`,
        [
          values.name,
          symbol,
          values.supply.split(".")[0],
          supplyRaw.toString(),
          currency.toLowerCase(),
          values.type,
          values.category,
          values.description,
          values.image,
          chainId,
          token,
          pool,
          factory,
        ],
      );
      console.log(`db     inserted ${inserted.rows[0].id}`);
    }
  } finally {
    await client.end();
  }
}
