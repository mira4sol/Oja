---
name: oja-protocol
description: "Use this skill whenever working on any part of the Oja digital asset protocol — a system for tokenizing Nigerian/African local assets (stocks, securities) on-chain, built for the Abuja Monad Blitz Hackathon. Covers smart contract architecture, admin token launch flow, Uniswap V3 pool creation on Monad devnet, keeper bot peg maintenance, price oracle integration, USDC pool pairing, currency awareness (USD/NGN), and access control patterns. Trigger when the user mentions Oja, keeper bot, asset tokenization, MTN stocks, Zenith Bank tokens, pool management, peg mechanism, or any of the contracts: OjaFactory, OjaToken, OjaPoolManager, or KeeperBot."
---

# Oja Protocol — Agent Skill File

> **Project:** Oja — Tokenized Local Asset Protocol
> **Hackathon:** Abuja Monad Blitz
> **Network:** Monad Devnet (EVM-compatible, Chain ID TBC from devnet docs)
> **Toolchain:** Foundry (forge, cast, anvil) — initialized from official Monad template
> **DEX:** Uniswap V3 (devnet deployment)
> **Goal:** Allow admins to launch on-chain representations of Nigerian assets (e.g. MTN stocks, Zenith Bank shares), paired with Mock USDC in a Uniswap V3 pool, with a keeper bot maintaining a 1:1 price peg using off-chain price feeds.

---

## 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    OFF-CHAIN LAYER                       │
│  Price Feed Server (HTTP/WebSocket)                      │
│  → Serves real asset prices (USD or NGN denomination)   │
│                                                          │
│  Keeper Bot (Node.js + ethers.js v6)                    │
│  → Polls price server every ~30s                        │
│  → Compares to on-chain pool price                      │
│  → Calls OjaPoolManager.rebalancePool() if off-peg      │
└───────────────────┬─────────────────────────────────────┘
                    │ (signed txs via RPC)
                    ▼
┌─────────────────────────────────────────────────────────┐
│               ON-CHAIN LAYER (Monad Devnet)              │
│                                                          │
│  OjaFactory.sol                                          │
│    └─ Admin-only: deploys OjaToken + creates V3 Pool    │
│                                                          │
│  OjaToken.sol  (ERC-20 + metadata)                      │
│    └─ currency: "USD" | "NGN"                           │
│    └─ blacklist: only blacklisted addresses cannot buy  │
│                                                          │
│  OjaPoolManager.sol                                      │
│    └─ Admin + Keeper: manage Uniswap V3 positions       │
│    └─ rebalancePool, addLiquidity, removeLiquidity      │
│                                                          │
│  MockUSDC.sol  (ERC-20, open mint — dev only)           │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Core Principles

1. **Open by default** — Anyone can buy unless explicitly blacklisted. There is NO whitelist.
2. **Blacklist blocks buyers only** — The `_beforeTokenTransfer` hook blocks blacklisted `to` addresses. Blacklisted addresses cannot receive tokens via any path (swap, direct transfer).
3. **Off-chain price, on-chain enforcement** — Smart contracts never call the price server. The keeper bot bridges the gap.
4. **Admin launches assets** — Only admin can deploy a new token + pool via `OjaFactory.launchAsset()`.
5. **Keeper and Admin share pool management** — Both can call `OjaPoolManager` to add/remove liquidity and rebalance.
6. **Currency awareness on-chain** — Each `OjaToken` stores its denomination (`"USD"` or `"NGN"`). The pool always pairs against MockUSDC. The keeper handles NGN→USD conversion off-chain before adjusting the pool.
7. **One pool per token** — Each asset token has exactly one Uniswap V3 pool paired with MockUSDC.

---

## 3. Project Structure (Foundry — Monad Template)

This project was bootstrapped from the **official Monad Foundry template**. Respect this layout — do not add a `hardhat.config.ts` or `package.json` at the root.

```
oja-protocol/
├── .agents/
│   └── skills/
│       └── oja-skill.md          ← THIS FILE (agent context)
├── .cursor/                       ← Cursor IDE config (do not modify)
├── .github/                       ← CI workflows
├── lib/                           ← Foundry dependencies (git submodules)
│   ├── forge-std/                 ← Foundry standard library
│   ├── openzeppelin-contracts/    ← OZ ERC-20, ReentrancyGuard, etc.
│   └── v3-periphery/              ← Uniswap V3 periphery (NonfungiblePositionManager)
│   └── v3-core/                   ← Uniswap V3 core (IUniswapV3Factory, IUniswapV3Pool)
├── script/                        ← Foundry deploy scripts (Solidity)
│   ├── Deploy.s.sol               ← Full deploy: MockUSDC → Factory → PoolManager
│   ├── LaunchAsset.s.sol          ← Admin: launch a new token (e.g. oMTN)
│   └── VerifyPool.s.sol           ← Read pool state post-launch
├── src/                           ← All production contracts go here
│   ├── OjaToken.sol
│   ├── OjaFactory.sol
│   ├── OjaPoolManager.sol
│   └── MockUSDC.sol
├── test/                          ← Foundry tests (Solidity, forge test)
│   ├── OjaToken.t.sol
│   ├── OjaFactory.t.sol
│   └── OjaPoolManager.t.sol
├── keeper-bot/                    ← Off-chain keeper (Node.js, separate package)
│   ├── src/
│   │   ├── index.ts
│   │   ├── priceFeeds.ts
│   │   ├── poolReader.ts
│   │   ├── pegController.ts
│   │   ├── txManager.ts
│   │   ├── currencyConverter.ts
│   │   └── config.ts
│   ├── .env.example
│   └── package.json
├── .gitignore
├── .gitmodules                    ← Tracks lib/ submodules
├── foundry.toml                   ← Foundry config (see section 4)
└── README.md
```

> **Rule:** All Solidity source files go in `src/`. All Foundry test files go in `test/` with `.t.sol` suffix. All deploy scripts go in `script/` with `.s.sol` suffix. Never put contracts in a `contracts/` folder — that is Hardhat convention.

---

## 4. Foundry Configuration (`foundry.toml`)

```toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
test = "test"
script = "script"
solc_version = "0.8.24"
optimizer = true
optimizer_runs = 200
remappings = [
  "@openzeppelin/contracts/=lib/openzeppelin-contracts/contracts/",
  "@uniswap/v3-core/=lib/v3-core/",
  "@uniswap/v3-periphery/=lib/v3-periphery/contracts/",
  "forge-std/=lib/forge-std/src/"
]

[rpc_endpoints]
monad_devnet = "${MONAD_DEVNET_RPC_URL}"

[etherscan]
monad_devnet = { key = "${MONAD_EXPLORER_API_KEY}", url = "${MONAD_EXPLORER_URL}" }
```

---

## 5. Smart Contract Specifications

### 5.1 `OjaToken.sol` — `src/OjaToken.sol`

**Inherits:** `ERC20`, `ReentrancyGuard` (OpenZeppelin)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract OjaToken is ERC20 {
    string public assetName;          // "MTN Nigeria Stock"
    string public currency;           // "USD" or "NGN"
    address public factory;           // OjaFactory — source of admin address

    mapping(address => bool) public blacklisted;

    modifier onlyAdmin() {
        require(msg.sender == IOjaFactory(factory).admin(), "Oja: not admin");
        _;
    }

    constructor(
        string memory _assetName,
        string memory _symbol,
        string memory _currency,
        uint256 _initialSupply,
        address _factory
    ) ERC20(_assetName, _symbol) {
        assetName = _assetName;
        currency = _currency;           // set once, never changed
        factory = _factory;
        _mint(msg.sender, _initialSupply);
    }

    function blacklist(address account) external onlyAdmin {
        blacklisted[account] = true;
        emit Blacklisted(account);
    }

    function removeBlacklist(address account) external onlyAdmin {
        blacklisted[account] = false;
        emit RemovedFromBlacklist(account);
    }

    // Blocks blacklisted addresses from RECEIVING tokens (buying/being sent to)
    function _beforeTokenTransfer(address from, address to, uint256 amount)
        internal override
    {
        require(!blacklisted[to], "Oja: recipient is blacklisted");
        super._beforeTokenTransfer(from, to, amount);
    }

    event Blacklisted(address indexed account);
    event RemovedFromBlacklist(address indexed account);
}
```

**Key rule:** Blacklist only blocks `to` (receivers/buyers). Senders are not blocked — this preserves the "anyone can buy unless blacklisted" spec.

---

### 5.2 `OjaFactory.sol` — `src/OjaFactory.sol`

**Purpose:** Single admin entry point. Deploys `MockUSDC` (once, in constructor), deploys `OjaToken` instances, creates + seeds Uniswap V3 pools, and provides rescue transfer functions for both USDC and any OjaToken.

```solidity
// Storage
address public admin;
address public keeper;
address public poolManager;
address public mockUSDC;            // deployed once in constructor
address public uniswapV3Factory;    // IUniswapV3Factory
address public positionManager;     // INonfungiblePositionManager

mapping(string => address) public tokenBySymbol;   // "oMTN" => token address
mapping(address => address) public tokenToPool;    // token address => pool address
address[] public allTokens;

// ── Constructor ──────────────────────────────────────────────────────────────
// Deploys MockUSDC with 1B supply to admin, then stores the address.
// No separate MockUSDC deploy step needed.
constructor(
    address _uniswapV3Factory,
    address _positionManager,
    address _admin          // admin wallet — receives full USDC supply
) {
    admin = _admin;
    uniswapV3Factory = _uniswapV3Factory;
    positionManager = _positionManager;
    mockUSDC = address(new MockUSDC(_admin));   // 1B USDC minted to admin
    emit MockUSDCDeployed(mockUSDC);
}

// ── Core launch — admin only ─────────────────────────────────────────────────
function launchAsset(
    string memory assetName,
    string memory assetSymbol,      // e.g. "oMTN"
    string memory currency,         // "USD" or "NGN"
    uint256 initialSupply,          // OjaToken supply (18 dec), e.g. 1_000_000e18
    uint256 usdcSeedAmount,         // USDC for initial pool liquidity (6 dec)
    uint24 poolFee,                 // 500 = 0.05%
    uint160 initialSqrtPriceX96,   // 1:1 price, pre-computed off-chain
    int24 tickLower,                // e.g. -10
    int24 tickUpper                 // e.g. +10
) external onlyAdmin returns (address token, address pool);

// ── Transfer helpers — admin only ────────────────────────────────────────────

// Pull USDC from admin treasury to any address
// (admin must have approved factory, or factory calls MockUSDC.distribute())
function sendUSDC(address to, uint256 amount) external onlyAdmin;

// Pull any OjaToken held by factory to any address
function sendToken(address token, address to, uint256 amount) external onlyAdmin;

// ── Setters ──────────────────────────────────────────────────────────────────
function setKeeper(address _keeper) external onlyAdmin;
function setAdmin(address _admin) external onlyAdmin;
function setPoolManager(address _poolManager) external onlyAdmin;
```

**Internal `launchAsset` execution order:**
```
1.  Deploy:   new OjaToken(assetName, assetSymbol, currency, initialSupply, address(this))
              → mints initialSupply to OjaFactory

2.  Sort:     (token0, token1) = sort(ojaToken, mockUSDC) by address (V3 requires t0 < t1)

3.  Pool:     IUniswapV3Factory.createPool(token0, token1, poolFee)

4.  Init:     IUniswapV3Pool(pool).initialize(initialSqrtPriceX96)

5.  Approve:  IERC20(ojaToken).approve(positionManager, initialSupply)
              IERC20(mockUSDC).approve(positionManager, usdcSeedAmount)
              ← admin must have pre-approved factory to spend their USDC, OR
                factory calls MockUSDC.distribute() first to pull USDC to itself

6.  Seed:     positionManager.mint(MintParams{
                token0, token1, fee, tickLower, tickUpper,
                amount0Desired, amount1Desired,
                amount0Min: 0, amount1Min: 0,
                recipient: address(poolManager),   ← LP NFT goes to PoolManager
                deadline: block.timestamp
              })

7.  Register: OjaPoolManager(poolManager).registerPosition(ojaToken, pool, tokenId)

8.  Store:    tokenBySymbol[assetSymbol] = ojaToken
              tokenToPool[ojaToken] = pool
              allTokens.push(ojaToken)

9.  Emit:     AssetLaunched(ojaToken, pool, assetSymbol, currency)
```

**Token ordering note:** Uniswap V3 requires `token0 < token1` by address value. Always sort before `createPool`:
```solidity
(address t0, address t1) = address(ojaToken) < mockUSDC
    ? (address(ojaToken), mockUSDC)
    : (mockUSDC, address(ojaToken));
```
The keeper and pool manager must also respect this ordering when reading/writing pool state.

**Events:**
```solidity
event MockUSDCDeployed(address indexed usdc);
event AssetLaunched(address indexed token, address indexed pool, string symbol, string currency);
event KeeperUpdated(address indexed newKeeper);
event AdminUpdated(address indexed newAdmin);
event USDCSent(address indexed to, uint256 amount);
event TokenSent(address indexed token, address indexed to, uint256 amount);
```

---

### 5.3 `OjaPoolManager.sol` — `src/OjaPoolManager.sol`

**Purpose:** Shared pool management for admin and keeper. Holds Uniswap V3 position NFT tokenIds. Both roles can rebalance.

```solidity
address public admin;      // synced from OjaFactory
address public keeper;     // synced from OjaFactory
address public factory;
address public positionManager;  // INonfungiblePositionManager

mapping(address => address) public tokenToPool;       // ojaToken => pool address
mapping(address => uint256) public tokenToPositionId; // ojaToken => LP NFT tokenId

modifier onlyKeeperOrAdmin() {
    require(msg.sender == admin || msg.sender == keeper, "Oja: unauthorized");
    _;
}

// Called by OjaFactory after minting initial position
function registerPosition(address token, address pool, uint256 tokenId)
    external onlyFactory;

// Keeper or Admin: burn old position, mint new one at updated tick range
function rebalancePool(
    address token,
    int24 newTickLower,
    int24 newTickUpper,
    uint256 amount0Desired,
    uint256 amount1Desired
) external onlyKeeperOrAdmin;

// Keeper or Admin: add more liquidity to existing position
function addLiquidity(
    address token,
    uint256 amount0,
    uint256 amount1
) external onlyKeeperOrAdmin;

// Keeper or Admin: remove liquidity (partial or full)
function removeLiquidity(address token, uint128 liquidityAmount)
    external onlyKeeperOrAdmin;

// Collect accrued swap fees
function collectFees(address token) external onlyKeeperOrAdmin;
```

**Rebalance pattern:**
```
1. removeLiquidity(token, currentLiquidity)   ← withdraw all
2. collectFees(token)                          ← sweep fees
3. mint new position at newTickLower/Upper     ← reenter at correct range
4. update tokenToPositionId[token]             ← store new tokenId
```

---

### 5.4 `MockUSDC.sol` — `src/MockUSDC.sol`

**Two responsibilities:**
1. Mint a massive one-time supply to the deployer (admin) on construction — no separate mint call needed after deploy.
2. Expose an admin-controlled `transfer` helper so admin can push USDC to any address (keeper wallet, test addresses, pool seeding, etc.) from a single treasury without calling standard ERC-20 directly every time.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDC is ERC20 {
    // 1 billion USDC = 1_000_000_000 * 10^6
    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10 ** 6;

    address public admin;

    modifier onlyAdmin() {
        require(msg.sender == admin, "MockUSDC: not admin");
        _;
    }

    constructor(address _admin) ERC20("Mock USDC", "USDC") {
        admin = _admin;
        // Mint entire supply to admin wallet on deploy — one shot, done
        _mint(_admin, INITIAL_SUPPLY);
    }

    // 6 decimals — matches real USDC
    function decimals() public pure override returns (uint8) {
        return 6;
    }

    // Admin can push USDC to any address (keeper, testers, pool seeding)
    // Convenience wrapper — admin could use standard transfer() too, but this
    // makes scripted distribution explicit and self-documenting
    function distribute(address to, uint256 amount) external onlyAdmin {
        _transfer(admin, to, amount);
        emit Distributed(to, amount);
    }

    // Emergency: mint more if 1B runs out during extended testing
    function mint(address to, uint256 amount) external onlyAdmin {
        _mint(to, amount);
    }

    // Admin handoff
    function setAdmin(address newAdmin) external onlyAdmin {
        admin = newAdmin;
    }

    event Distributed(address indexed to, uint256 amount);
}
```

**Supply math:**
```
1,000,000,000 USDC × 10^6 = 1_000_000_000_000_000 raw units (1 quadrillion)
```
This is more than enough for any devnet test scenario — pool seeding, keeper top-ups, user test buys.

> **Decimal note:** MockUSDC = 6 decimals (real USDC). OjaToken = 18 decimals (ERC20 default). All pool math and keeper tick calculations must account for this 12-decimal difference when computing `sqrtPriceX96`.

---

## 6. Foundry Scripts (`script/`)

Scripts use `forge script` — they are Solidity, not TypeScript.

### `Deploy.s.sol`

**Note:** MockUSDC is no longer deployed separately. `OjaFactory` deploys it internally in its constructor and mints 1B USDC to the admin. The deploy script only needs to deploy `OjaFactory` + `OjaPoolManager`.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/OjaFactory.sol";
import "../src/OjaPoolManager.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address deployerAddr = vm.addr(deployerKey);
        address uniV3Factory = vm.envAddress("UNISWAP_V3_FACTORY");
        address positionManager = vm.envAddress("UNISWAP_POSITION_MANAGER");
        address keeperWallet = vm.envAddress("KEEPER_WALLET");

        vm.startBroadcast(deployerKey);

        // OjaFactory constructor deploys MockUSDC internally
        // and mints 1,000,000,000 USDC (6 dec) to deployerAddr
        OjaFactory factory = new OjaFactory(
            uniV3Factory,
            positionManager,
            deployerAddr        // admin = deployer wallet; receives full USDC supply
        );

        OjaPoolManager poolManager = new OjaPoolManager(
            address(factory),
            positionManager
        );

        // Wire up PoolManager and Keeper
        factory.setPoolManager(address(poolManager));
        factory.setKeeper(keeperWallet);

        vm.stopBroadcast();

        // MockUSDC address is readable from factory after deploy
        console.log("OjaFactory:    ", address(factory));
        console.log("OjaPoolManager:", address(poolManager));
        console.log("MockUSDC:      ", factory.mockUSDC());
        console.log("Admin (USDC treasury):", deployerAddr);
        console.log("Keeper wallet: ", keeperWallet);
    }
}
```

**Run command:**
```bash
forge script script/Deploy.s.sol \
  --rpc-url $MONAD_DEVNET_RPC_URL \
  --broadcast \
  --verify \
  -vvvv
```

### `LaunchAsset.s.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/OjaFactory.sol";

contract LaunchAssetScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        address factoryAddr = vm.envAddress("OJA_FACTORY_ADDRESS");
        OjaFactory factory = OjaFactory(factoryAddr);

        // Pre-approve factory to pull USDC for pool seeding
        // (admin holds all USDC — factory needs allowance to seed the pool)
        uint256 usdcSeed = 100_000 * 10 ** 6; // 100,000 USDC seed liquidity

        vm.startBroadcast(adminKey);

        IERC20(factory.mockUSDC()).approve(address(factory), usdcSeed);

        (address token, address pool) = factory.launchAsset(
            "MTN Nigeria Stock",    // assetName
            "oMTN",                 // assetSymbol
            "NGN",                  // currency
            1_000_000 * 1e18,       // initialSupply (1M oMTN, 18 dec)
            usdcSeed,               // USDC seed for pool
            500,                    // poolFee 0.05%
            79228162514264337593543950336, // sqrtPriceX96 for ~1:1 (adjust for decimals)
            -10,                    // tickLower
            10                      // tickUpper
        );

        vm.stopBroadcast();

        console.log("oMTN token:", token);
        console.log("Pool:      ", pool);
    }
}
```

### `DistributeUSDC.s.sol`

Utility script — send USDC from admin treasury to any address (testers, keeper top-up, etc.)

```solidity
contract DistributeUSDCScript is Script {
    function run() external {
        uint256 adminKey = vm.envUint("PRIVATE_KEY");
        address factoryAddr = vm.envAddress("OJA_FACTORY_ADDRESS");
        address recipient = vm.envAddress("RECIPIENT");
        uint256 amount = vm.envUint("AMOUNT"); // in raw 6-dec units

        vm.startBroadcast(adminKey);
        OjaFactory(factoryAddr).sendUSDC(recipient, amount);
        vm.stopBroadcast();

        console.log("Sent", amount, "raw USDC to", recipient);
    }
}
```

---

## 7. Foundry Tests (`test/`)

All tests use `forge-std/Test.sol`. Run with `forge test -vvvv`.

### `OjaToken.t.sol` — key test cases

```solidity
contract OjaTokenTest is Test {
    // test_blacklistedCannotReceive
    // → transfer to blacklisted address should revert with "Oja: recipient is blacklisted"

    // test_nonBlacklistedCanBuy
    // → random address can receive tokens freely

    // test_onlyAdminCanBlacklist
    // → non-admin calling blacklist() should revert

    // test_removeBlacklistRestoresAccess
    // → after removeBlacklist, address can receive again

    // test_currencyStoredCorrectly
    // → token.currency() returns "NGN" or "USD" as set at deploy
}
```

### `OjaFactory.t.sol` — key test cases

```solidity
contract OjaFactoryTest is Test {
    // test_constructorDeploysMockUSDC
    // → factory.mockUSDC() != address(0) after deploy
    // → MockUSDC(factory.mockUSDC()).balanceOf(admin) == 1_000_000_000 * 10^6

    // test_constructorMintsFullSupplyToAdmin
    // → admin holds entire 1B USDC supply immediately after deploy (no extra mint call)

    // test_launchAssetDeploysToken
    // → token address != address(0) after launch

    // test_launchAssetCreatesPool
    // → pool address != address(0); pool is initialized (slot0.sqrtPriceX96 != 0)

    // test_onlyAdminCanLaunch
    // → non-admin calling launchAsset() reverts with "Oja: not admin"

    // test_tokenSymbolRegistered
    // → factory.tokenBySymbol("oMTN") == deployed token address

    // test_tokenOrdering
    // → pool was created with token0 < token1 (Uniswap V3 invariant holds)

    // test_sendUSDC_transfersCorrectAmount
    // → admin calls sendUSDC(recipient, 500e6)
    // → recipient USDC balance increases by 500e6
    // → admin balance decreases by 500e6

    // test_sendUSDC_onlyAdmin
    // → non-admin calling sendUSDC() reverts

    // test_sendToken_transfersOjaToken
    // → after launchAsset, factory holds oMTN supply
    // → admin calls sendToken(oMTN, recipient, 1000e18)
    // → recipient oMTN balance == 1000e18

    // test_sendToken_onlyAdmin
    // → non-admin calling sendToken() reverts

    // test_sendToken_revertsForUnknownToken
    // → calling sendToken with an address factory doesn't hold reverts or transfers 0
}
```

### `OjaPoolManager.t.sol` — key test cases

```solidity
contract OjaPoolManagerTest is Test {
    // test_onlyKeeperOrAdminCanRebalance
    // test_rebalanceUpdatesTickRange
    // test_addLiquidityIncreasesPosition
    // test_removeLiquidityDecreasesPosition
    // test_collectFeesTransfersToManager
}
```

---

## 8. Keeper Bot Specification

### Structure — `keeper-bot/`

```
keeper-bot/
├── src/
│   ├── index.ts              ← entry point, polling loop
│   ├── config.ts             ← env vars, contract addresses, ABIs
│   ├── priceFeeds.ts         ← HTTP fetch from Oja price server
│   ├── poolReader.ts         ← read slot0 from Uniswap V3 pool (sqrtPriceX96 → price)
│   ├── pegController.ts      ← deviation check + rebalance decision
│   ├── txManager.ts          ← ethers.js: sign + send + wait for confirmation
│   └── currencyConverter.ts  ← NGN price → USD equivalent
├── .env.example
├── package.json
└── tsconfig.json
```

### `.env.example`

```env
MONAD_DEVNET_RPC_URL=https://devnet-rpc.monad.xyz
KEEPER_PRIVATE_KEY=0x...
OJA_FACTORY_ADDRESS=0x...
OJA_POOL_MANAGER_ADDRESS=0x...
MOCK_USDC_ADDRESS=0x...
PRICE_SERVER_URL=https://prices.oja.xyz/api
POLL_INTERVAL_MS=30000
PEG_DEVIATION_THRESHOLD=0.005
USD_NGN_RATE_URL=https://prices.oja.xyz/api/rates/ngn
```

### Core peg logic — `pegController.ts`

```typescript
const THRESHOLD = parseFloat(process.env.PEG_DEVIATION_THRESHOLD!); // e.g. 0.005 = 0.5%

export async function checkAndRebalance(token: TokenConfig) {
  // 1. Fetch off-chain price
  const { price, currency } = await fetchPrice(token.symbol);

  // 2. Normalise to USD
  const targetUSD = currency === "NGN"
    ? price / await fetchUSDNGNRate()
    : price;

  // 3. Read pool price (decode sqrtPriceX96 from slot0)
  //    Adjust for decimal difference: OjaToken = 18 decimals, USDC = 6 decimals
  const poolPrice = await readPoolPrice(token.poolAddress, token.isToken0);

  // 4. Deviation check
  const deviation = Math.abs(poolPrice - targetUSD) / targetUSD;
  console.log(`[${token.symbol}] pool=${poolPrice} target=${targetUSD} dev=${(deviation*100).toFixed(3)}%`);

  // 5. Rebalance if needed
  if (deviation > THRESHOLD) {
    const { tickLower, tickUpper, sqrtPriceX96 } = computeTicksForPrice(targetUSD);
    await rebalancePool(token.address, tickLower, tickUpper, sqrtPriceX96);
    console.log(`[${token.symbol}] ✅ Rebalanced → ticks [${tickLower}, ${tickUpper}]`);
  }
}
```

### Decimal math note (critical)

When converting `sqrtPriceX96` to a human price, account for the decimal difference between OjaToken (18) and MockUSDC (6):

```typescript
// price = (sqrtPriceX96 / 2^96)^2 * (10^decimals0 / 10^decimals1)
const Q96 = 2n ** 96n;
const rawPrice = (sqrtPriceX96 * sqrtPriceX96) / (Q96 * Q96);
const adjusted = rawPrice * (10n ** 18n) / (10n ** 6n); // token0=18dec, USDC=6dec
```

---

## 9. Access Control Matrix

| Action                        | Admin | Keeper | Anyone               |
| ----------------------------- | ----- | ------ | -------------------- |
| Launch new asset token + pool | ✅     | ❌      | ❌                    |
| Rebalance pool (peg)          | ✅     | ✅      | ❌                    |
| Add liquidity to pool         | ✅     | ✅      | ❌                    |
| Remove liquidity from pool    | ✅     | ✅      | ❌                    |
| Collect pool fees             | ✅     | ✅      | ❌                    |
| Blacklist / unblacklist buyer | ✅     | ❌      | ❌                    |
| Set new keeper address        | ✅     | ❌      | ❌                    |
| Set new admin address         | ✅     | ❌      | ❌                    |
| Buy/receive a token           | ✅     | ✅      | ✅ unless blacklisted |
| Mint MockUSDC                 | ✅     | ✅      | ✅ (dev only)         |

---

## 10. Deployment Order (Monad Devnet)

```bash
# 1. Install Foundry deps (submodules)
forge install OpenZeppelin/openzeppelin-contracts
forge install Uniswap/v3-core
forge install Uniswap/v3-periphery

# 2. Configure env
cp .env.example .env
# Required vars:
#   PRIVATE_KEY                → admin wallet private key
#   MONAD_DEVNET_RPC_URL       → Monad devnet RPC
#   UNISWAP_V3_FACTORY         → V3 factory address on Monad devnet
#   UNISWAP_POSITION_MANAGER   → NonfungiblePositionManager address
#   KEEPER_WALLET              → keeper bot wallet address (funded with MON for gas)

# 3. Deploy OjaFactory + OjaPoolManager
#    MockUSDC is deployed INSIDE OjaFactory constructor automatically.
#    Admin wallet receives 1,000,000,000 USDC (6 dec) immediately.
forge script script/Deploy.s.sol --rpc-url $MONAD_DEVNET_RPC_URL --broadcast -vvvv

# 4. Save deployed addresses to .env
#    OJA_FACTORY_ADDRESS=<from Deploy output>
#    OJA_POOL_MANAGER_ADDRESS=<from Deploy output>
#    MOCK_USDC_ADDRESS=<from Deploy output — factory.mockUSDC()>

# 5. (Optional) Distribute USDC to test wallets / keeper
forge script script/DistributeUSDC.s.sol \
  --rpc-url $MONAD_DEVNET_RPC_URL --broadcast \
  -vvvv
# Or via cast:
cast send $OJA_FACTORY "sendUSDC(address,uint256)" $RECIPIENT 10000000000 \
  --rpc-url $MONAD_DEVNET_RPC_URL --private-key $PRIVATE_KEY

# 6. Launch first asset (approve factory to pull USDC for pool seed, then launch)
forge script script/LaunchAsset.s.sol --rpc-url $MONAD_DEVNET_RPC_URL --broadcast -vvvv

# 7. Start keeper bot
cd keeper-bot && npm install && npm run start
```

**Deployment produces exactly 3 contracts** (MockUSDC is internal to step 3):
```
OjaFactory      → contains + controls MockUSDC
OjaPoolManager  → manages V3 positions
MockUSDC        → deployed by factory, address readable via factory.mockUSDC()
```

---

## 11. Key Design Decisions

| Decision                                | Rationale                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Foundry, not Hardhat**                | Project uses official Monad Foundry template. Faster tests, native Solidity scripts, better fork simulation.  |
| **Off-chain price feed**                | No Chainlink on Monad devnet yet; avoids oracle complexity for hackathon scope.                               |
| **Keeper bridges price → pool**         | Clean separation — contracts have no oracle dependency; keeper is upgradeable without touching Solidity.      |
| **Tight Uniswap V3 tick range**         | Concentrates liquidity near 1:1, making peg cheaper to defend. Keeper rebalances the range when price drifts. |
| **Blacklist blocks `to` only**          | Anyone can buy; only explicitly flagged accounts are blocked from receiving. No whitelist.                    |
| **Currency field on OjaToken**          | Lets UI and keeper determine denomination without extra infra. Keeper converts NGN→USD off-chain.             |
| **Pool always in MockUSDC (6 dec)**     | Simplifies peg math. All assets share one quote token.                                                        |
| **OjaFactory owns initial mint + seed** | Admin launches atomically — no partial state where token exists but pool doesn't.                             |
| **OjaPoolManager holds position NFTs**  | Separates position custody from factory logic; keeper can manage liquidity without factory access.            |

---

## 12. Common Commands (Quick Reference)

```bash
# Compile contracts
forge build

# Run all tests
forge test -vvvv

# Run a single test file
forge test --match-path test/OjaToken.t.sol -vvvv

# Run a single test function
forge test --match-test test_blacklistedCannotReceive -vvvv

# Deploy to Monad devnet
forge script script/Deploy.s.sol --rpc-url $MONAD_DEVNET_RPC_URL --broadcast

# Read on-chain state with cast
cast call $OJA_FACTORY "admin()(address)" --rpc-url $MONAD_DEVNET_RPC_URL
cast call $OJA_TOKEN "currency()(string)" --rpc-url $MONAD_DEVNET_RPC_URL

# Send a tx with cast
cast send $OJA_FACTORY "setKeeper(address)" $KEEPER \
  --rpc-url $MONAD_DEVNET_RPC_URL --private-key $PRIVATE_KEY

# Check pool price (slot0)
cast call $POOL "slot0()" --rpc-url $MONAD_DEVNET_RPC_URL

# Format: forge fmt
forge fmt
```

---

## 13. Vocabulary / Glossary

| Term                | Meaning                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| **OjaToken**        | ERC-20 representing a real-world Nigerian asset (stock, security)                                        |
| **oMTN / oZENITH**  | Symbol convention for Oja-tokenized assets                                                               |
| **Keeper Bot**      | Off-chain Node.js process that maintains the 1:1 peg by rebalancing the Uniswap V3 pool                  |
| **Peg**             | The target price: 1 OjaToken = 1 USDC (in USDC terms, adjusted for the real-world asset price)           |
| **Price Server**    | Oja team's HTTP API — single source of truth for asset prices in USD or NGN                              |
| **Pool Fee Tier**   | Uniswap V3 fee — use `500` (0.05%) for stable/pegged pairs                                               |
| **Tick Range**      | The price range where liquidity is active in Uniswap V3 — kept tight (e.g. -10 to +10) for pegged assets |
| **sqrtPriceX96**    | Uniswap V3's internal fixed-point price encoding — compute via `TickMath.getSqrtRatioAtTick()`           |
| **currency field**  | `"USD"` or `"NGN"` — stored immutably on each OjaToken at deploy time                                    |
| **MockUSDC**        | Dev-only ERC-20 with 6 decimals and open `mint()` — the quote token for all Oja pools                    |
| **positionManager** | Uniswap V3 `NonfungiblePositionManager` — manages LP positions as NFTs                                   |
| **rebalance**       | Keeper action: remove liquidity at old tick range, re-add at new range centered on current price         |
| **slot0**           | Uniswap V3 pool's primary state slot — contains `sqrtPriceX96`, current tick, fee, etc.                  |
| **forge**           | Foundry's build/test/script tool                                                                         |
| **cast**            | Foundry's CLI for reading/writing chain state                                                            |
| **anvil**           | Foundry's local devnet (used for local testing before Monad devnet)                                      |