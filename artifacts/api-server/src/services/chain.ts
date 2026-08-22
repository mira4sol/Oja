import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  createWalletClient,
  defineChain,
  fallback,
  formatUnits,
  http,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { env } from "../utils/env";

const DEFAULT_RPC_FALLBACKS = [
  "https://rpc-testnet.monadinfra.com",
  "https://rpc.ankr.com/monad_testnet",
];

function rpcUrls(): string[] {
  const extra = (process.env.MONAD_RPC_FALLBACKS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return [...new Set([env.MONAD_RPC_URL, ...extra, ...DEFAULT_RPC_FALLBACKS])];
}

function rpcTransport() {
  const transports = rpcUrls().map((url) =>
    http(url, { timeout: 20_000, retryCount: 3, retryDelay: 400 }),
  );
  return transports.length === 1 ? transports[0]! : fallback(transports);
}

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;

const monadTestnet = defineChain({
  id: env.MONAD_CHAIN_ID,
  name: "Monad Testnet",
  nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 },
  rpcUrls: { default: { http: rpcUrls() } },
  blockExplorers: {
    default: { name: "MonadVision", url: "https://testnet.monadvision.com" },
  },
});

export const LAUNCH_POOL_FEE = 500;
export const LAUNCH_TICK_LOWER = -10;
export const LAUNCH_TICK_UPPER = 10;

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
    name: "mintAsset",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "burnAsset",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "from", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "swapExactUSDCForTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "usdcAmount", type: "uint256" },
      { name: "recipient", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "buyFor",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "usdcAmount", type: "uint256" },
      { name: "investor", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "mockUSDC",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
] as const;

const erc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "totalSupply",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "transferFrom",
    stateMutability: "nonpayable",
    inputs: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
] as const;

function adminAccount() {
  const key = env.OJA_ADMIN_PRIVATE_KEY.startsWith("0x")
    ? (env.OJA_ADMIN_PRIVATE_KEY as Hex)
    : (`0x${env.OJA_ADMIN_PRIVATE_KEY}` as Hex);
  return privateKeyToAccount(key);
}

export function getPublicClient() {
  return createPublicClient({
    chain: monadTestnet,
    transport: rpcTransport(),
  });
}

export function getWalletClient() {
  if (!env.OJA_ADMIN_PRIVATE_KEY || !env.OJA_FACTORY_ADDRESS || !env.MOCK_USDC_ADDRESS) {
    throw new Error("Set OJA_ADMIN_PRIVATE_KEY, OJA_FACTORY_ADDRESS, and MOCK_USDC_ADDRESS in api-server .env");
  }
  const account = adminAccount();
  return createWalletClient({
    account,
    chain: monadTestnet,
    transport: rpcTransport(),
  });
}

function isRpcTransportError(error: unknown): boolean {
  const text =
    error instanceof Error
      ? `${error.name} ${error.message} ${error.cause ?? ""}`
      : String(error);
  return /fetch failed|HTTP request failed|Unable to connect|ECONNRESET|ETIMEDOUT|UND_ERR|socket hang up|network/i.test(
    text,
  );
}

function formatChainError(error: unknown): string {
  const text =
    error instanceof Error
      ? `${error.name} ${error.message} ${error.cause ?? ""}`
      : String(error);
  if (/insufficient funds|insufficient balance/i.test(text)) {
    return "The factory admin wallet needs more testnet MON for gas. Fund it from https://faucet.monad.xyz and try again.";
  }
  if (isRpcTransportError(error) || /fetch failed|HTTP request failed|viem@/i.test(text)) {
    return "Monad RPC dropped the request. Wait a few seconds and try launching again.";
  }
  if (error instanceof BaseError) {
    const revert = error.walk((err) => err instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      return revert.reason ?? revert.shortMessage ?? error.shortMessage;
    }
    return error.shortMessage || error.message;
  }
  return error instanceof Error ? error.message : "On-chain call failed";
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function readFactory<TFunctionName extends "tokenBySymbol" | "tokenToPool">(
  publicClient: ReturnType<typeof getPublicClient>,
  functionName: TFunctionName,
  args: TFunctionName extends "tokenBySymbol" ? readonly [string] : readonly [Address],
): Promise<Address> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return (await publicClient.readContract({
        address: (env.OJA_FACTORY_ADDRESS || ZERO_ADDRESS) as Address,
        abi: factoryAbi,
        functionName,
        args: args as never,
      })) as Address;
    } catch (error) {
      lastError = error;
      if (!isRpcTransportError(error) || attempt === 3) break;
      await sleep(400 * (attempt + 1));
    }
  }
  throw lastError;
}

const FALLBACK_GAS = 8_000_000n;

async function writeAsAdmin<
  const TAbi extends typeof factoryAbi | typeof erc20Abi,
  TFunctionName extends string,
>(params: {
  address: Address;
  abi: TAbi;
  functionName: TFunctionName;
  args: readonly unknown[];
}): Promise<Hex> {
  const publicClient = getPublicClient();
  const wallet = getWalletClient();
  try {
    const [estimatedGas, gasPrice, balance] = await Promise.all([
      publicClient
        .estimateContractGas({
          account: wallet.account,
          address: params.address,
          abi: params.abi,
          functionName: params.functionName as never,
          args: params.args as never,
        })
        .catch(() => FALLBACK_GAS),
      publicClient.getGasPrice(),
      publicClient.getBalance({ address: wallet.account.address }),
    ]);
    const padded = (estimatedGas * 130n) / 100n;
    const budget = (balance * 85n) / 100n;
    const maxGas = gasPrice > 0n ? budget / gasPrice : FALLBACK_GAS;
    const gas = [padded, FALLBACK_GAS, maxGas].reduce(
      (min, value) => (value > 21_000n && value < min ? value : min),
      FALLBACK_GAS,
    );
    if (gasPrice * gas > balance) {
      throw new Error(
        "The factory admin wallet needs more testnet MON for gas. Fund it from https://faucet.monad.xyz and try again.",
      );
    }

    const hash = await wallet.writeContract({
      account: wallet.account,
      address: params.address,
      abi: params.abi,
      functionName: params.functionName as never,
      args: params.args as never,
      type: "legacy",
      gas,
      gasPrice,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      throw new Error(`Transaction reverted: ${hash}`);
    }
    return hash;
  } catch (error) {
    throw new Error(formatChainError(error));
  }
}

const poolAbi = [
  {
    type: "function",
    name: "token0",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "token1",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "slot0",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "sqrtPriceX96", type: "uint160" },
      { name: "tick", type: "int24" },
      { name: "observationIndex", type: "uint16" },
      { name: "observationCardinality", type: "uint16" },
      { name: "observationCardinalityNext", type: "uint16" },
      { name: "feeProtocol", type: "uint8" },
      { name: "unlocked", type: "bool" },
    ],
  },
] as const;

function sqrtPriceToHuman(sqrtPriceX96: bigint, decimals0: number, decimals1: number): number {
  const scale = 18n;
  const num = sqrtPriceX96 * sqrtPriceX96 * 10n ** (BigInt(decimals0) + scale);
  const den = (2n ** 96n) * (2n ** 96n) * 10n ** BigInt(decimals1);
  return Number(num / den) / 1e18;
}

const MONAD_MAINNET_USDC = "0x754704Bc059F8C67012fEd69BC8A327a5aafb603" as Address;

export type CashToken = {
  address: Address;
  symbol: string;
  name: string;
  decimals: number;
  kind: "mock" | "native";
};

export function cashToken(): CashToken {
  if (env.MONAD_CHAIN_ID === 143) {
    return {
      address: (env.USDC_ADDRESS || MONAD_MAINNET_USDC) as Address,
      symbol: "USDC",
      name: "USD Coin",
      decimals: 6,
      kind: "native",
    };
  }
  return {
    address: (env.MOCK_USDC_ADDRESS || ZERO_ADDRESS) as Address,
    symbol: "USDC",
    name: "Mock USDC",
    decimals: 6,
    kind: "mock",
  };
}

function isUsableAddress(value: string): value is Address {
  return /^0x[0-9a-fA-F]{40}$/.test(value) && value.toLowerCase() !== ZERO_ADDRESS;
}

export type TokenBalance = {
  address: Address;
  raw: bigint;
  human: number;
};

export async function readTokenBalances(
  owner: Address,
  tokens: Array<{ address: Address; decimals: number }>,
): Promise<TokenBalance[]> {
  const unique = new Map<string, { address: Address; decimals: number }>();
  for (const token of tokens) {
    if (!isUsableAddress(token.address)) continue;
    unique.set(token.address.toLowerCase(), token);
  }
  const list = [...unique.values()];
  if (list.length === 0) return [];

  const publicClient = getPublicClient();
  const toHuman = (raw: bigint, decimals: number) => {
    const n = Number(formatUnits(raw, decimals));
    return Number.isFinite(n) ? n : 0;
  };

  try {
    const results = await publicClient.multicall({
      contracts: list.map((token) => ({
        address: token.address,
        abi: erc20Abi,
        functionName: "balanceOf" as const,
        args: [owner] as const,
      })),
      allowFailure: true,
    });
    return list.map((token, index) => {
      const result = results[index];
      const raw = result?.status === "success" ? result.result : 0n;
      return { address: token.address, raw, human: toHuman(raw, token.decimals) };
    });
  } catch {
    const results = await Promise.all(
      list.map(async (token) => {
        try {
          const raw = await publicClient.readContract({
            address: token.address,
            abi: erc20Abi,
            functionName: "balanceOf",
            args: [owner],
          });
          return { address: token.address, raw, human: toHuman(raw, token.decimals), ok: true };
        } catch {
          return { address: token.address, raw: 0n, human: 0, ok: false };
        }
      }),
    );
    if (results.every((item) => !item.ok)) {
      throw new Error("Could not read wallet balances from Monad");
    }
    return results.map(({ address, raw, human }) => ({ address, raw, human }));
  }
}

export const chainService = {
  factory: (env.OJA_FACTORY_ADDRESS || ZERO_ADDRESS) as Address,
  usdc: cashToken().address,
  cash: cashToken(),
  chainId: env.MONAD_CHAIN_ID,
  adminAddress: () => adminAccount().address,

  async launchAsset(params: {
    name: string;
    symbol: string;
    currency: "NGN" | "USD";
    supplyHuman: string;
    usdcSeedHuman?: string;
  }): Promise<{ token: Address; pool: Address; txHash: Hex; supplyRaw: bigint }> {
    const publicClient = getPublicClient();
    const supplyRaw = parseUnits(params.supplyHuman, 18);
    const seedHuman = params.usdcSeedHuman ?? String(Math.min(100_000, Math.max(1_000, Number(params.supplyHuman) * 0.1 || 1_000)));
    const usdcSeed = parseUnits(seedHuman, 6);

    try {
      const existing = await readFactory(publicClient, "tokenBySymbol", [params.symbol]);
      if (existing !== "0x0000000000000000000000000000000000000000") {
        throw new Error(`Symbol ${params.symbol} already launched on-chain`);
      }

      const hash = await writeAsAdmin({
        address: this.factory,
        abi: factoryAbi,
        functionName: "launchAsset",
        args: [
          params.name,
          params.symbol,
          params.currency,
          supplyRaw,
          usdcSeed,
          LAUNCH_POOL_FEE,
          0n,
          LAUNCH_TICK_LOWER,
          LAUNCH_TICK_UPPER,
        ],
      });

      const token = await readFactory(publicClient, "tokenBySymbol", [params.symbol]);
      const pool = await readFactory(publicClient, "tokenToPool", [token]);

      return { token, pool, txHash: hash, supplyRaw };
    } catch (error) {
      throw new Error(formatChainError(error));
    }
  },

  async mint(token: Address, to: Address, amountHuman: string): Promise<Hex> {
    return writeAsAdmin({
      address: this.factory,
      abi: factoryAbi,
      functionName: "mintAsset",
      args: [token, to, parseUnits(amountHuman, 18)],
    });
  },

  async burn(token: Address, from: Address, amountHuman: string): Promise<Hex> {
    return writeAsAdmin({
      address: this.factory,
      abi: factoryAbi,
      functionName: "burnAsset",
      args: [token, from, parseUnits(amountHuman, 18)],
    });
  },

  async readSupply(token: Address): Promise<{ raw: bigint; human: string }> {
    const raw = await getPublicClient().readContract({
      address: token,
      abi: erc20Abi,
      functionName: "totalSupply",
    });
    const formatted = formatUnits(raw, 18);
    const human = formatted.includes(".") ? formatted.replace(/\.?0+$/, "") : formatted;
    return { raw, human: human || "0" };
  },

  async readPoolPrice(pool: Address, token: Address): Promise<{ priceUsdPerToken: number }> {
    const publicClient = getPublicClient();
    const [token0, slot0] = await Promise.all([
      publicClient.readContract({ address: pool, abi: poolAbi, functionName: "token0" }),
      publicClient.readContract({ address: pool, abi: poolAbi, functionName: "slot0" }),
    ]);
    const sqrtPriceX96 = slot0[0];
    const isToken0 = token0.toLowerCase() === token.toLowerCase();
    const dec0 = isToken0 ? 18 : 6;
    const dec1 = isToken0 ? 6 : 18;
    const token1PerToken0 = sqrtPriceToHuman(sqrtPriceX96, dec0, dec1);
    const priceUsdPerToken = isToken0 ? token1PerToken0 : 1 / token1PerToken0;
    if (!Number.isFinite(priceUsdPerToken) || priceUsdPerToken <= 0) {
      throw new Error("Could not read pool price");
    }
    return { priceUsdPerToken };
  },

  async readUsdc(owner: Address): Promise<{ balance: bigint; allowanceForAdmin: bigint }> {
    const publicClient = getPublicClient();
    const spender = adminAccount().address;
    const [balance, allowanceForAdmin] = await Promise.all([
      publicClient.readContract({
        address: this.usdc,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [owner],
      }),
      publicClient.readContract({
        address: this.usdc,
        abi: erc20Abi,
        functionName: "allowance",
        args: [owner, spender],
      }),
    ]);
    return { balance, allowanceForAdmin };
  },

  /**
   * Collect USDC from the investor, then fill 1 USDC → 1 token from factory inventory.
   * The deployed factory pulls from msg.sender, so we pull to the admin signer first.
   * After a factory upgrade, switch this to `buyFor` so USDC never sits with admin.
   */
  async buyWithUsdc(token: Address, usdcHuman: string, investor: Address): Promise<Hex> {
    const usdcAmount = parseUnits(usdcHuman, 6);
    const admin = adminAccount().address;

    await writeAsAdmin({
      address: this.usdc,
      abi: erc20Abi,
      functionName: "transferFrom",
      args: [investor, admin, usdcAmount],
    });

    await writeAsAdmin({
      address: this.usdc,
      abi: erc20Abi,
      functionName: "approve",
      args: [this.factory, usdcAmount],
    });

    return writeAsAdmin({
      address: this.factory,
      abi: factoryAbi,
      functionName: "swapExactUSDCForTokens",
      args: [token, usdcAmount, investor],
    });
  },
};
