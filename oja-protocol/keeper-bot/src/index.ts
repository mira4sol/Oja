import { Contract, JsonRpcProvider, Wallet } from "ethers";
import { config, FACTORY_ABI, POOL_ABI, POOL_MANAGER_ABI, TOKEN_ABI } from "./config.ts";
import { checkAndRebalance, type TokenConfig } from "./pegController.ts";

const runOnce = process.argv.includes("--once");

async function loadTokens(factory: Contract): Promise<TokenConfig[]> {
  const length = Number(await factory.allTokensLength());
  const tokens: TokenConfig[] = [];
  for (let i = 0; i < length; i++) {
    const address = await factory.allTokens(i);
    const token = new Contract(address, TOKEN_ABI, factory.runner);
    const [symbol, decimals, poolAddress] = await Promise.all([
      token.symbol(),
      token.decimals(),
      factory.tokenToPool(address),
    ]);
    tokens.push({
      address,
      symbol,
      poolAddress,
      decimals: Number(decimals),
    });
  }
  return tokens;
}

async function tick(factory: Contract, poolManager: Contract): Promise<void> {
  const tokens = await loadTokens(factory);
  if (tokens.length === 0) {
    console.log("No launched assets yet");
    return;
  }

  for (const token of tokens) {
    try {
      const pool = new Contract(token.poolAddress, POOL_ABI, factory.runner);
      await checkAndRebalance(token, pool, poolManager, 6);
    } catch (err) {
      console.error(`[${token.symbol}] keeper error:`, err);
    }
  }
}

async function main(): Promise<void> {
  const provider = new JsonRpcProvider(config.rpcUrl, 10143);
  const wallet = new Wallet(config.keeperKey, provider);
  const factory = new Contract(config.factoryAddress, FACTORY_ABI, wallet);
  const poolManager = new Contract(config.poolManagerAddress, POOL_MANAGER_ABI, wallet);

  console.log(`Oja keeper starting as ${wallet.address}`);
  console.log(`Factory ${config.factoryAddress}`);
  console.log(`RPC ${config.rpcUrl}`);

  await tick(factory, poolManager);
  if (runOnce) return;

  setInterval(() => {
    void tick(factory, poolManager);
  }, config.pollIntervalMs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
