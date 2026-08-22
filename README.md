# Oja

**Oja is a decentralized digital asset platform on Monad for issuing tokenized stocks and enabling high-frequency, low-latency trading.**

## Project Description

Oja is a next-generation digital asset platform built on Monad, designed to bridge traditional finance with decentralized infrastructure. The platform enables institutions and creators to seamlessly issue compliant digital assets—including tokenized equities, real-world assets (RWAs), and digital securities—while providing retail and institutional users with a high-performance marketplace to trade them.

By leveraging Monad’s high-throughput, EVM-compatible execution layer, Oja solves the speed and cost bottlenecks traditional blockchains face when handling order-book mechanics and real-time asset settlement. Users gain access to instant trade execution, minimal gas fees, and deep liquidity for real-world and digital assets. Oja combines the compliance, asset diversity, and structure of traditional stock exchanges with the permissionless accessibility, self-custody, and transparency of decentralized finance.

## Admin dashboard access

The admin dashboard is gated. To get the **admin** role on your account so you can fully test issuance and admin flows, request access from:

- X: [4k_mira](https://x.com/4k_mira)
- Telegram: [Mira4Sol](https://t.me/Mira4Sol)

## Monad Testnet deployments

Live protocol contracts on **Monad Testnet** (chain ID `10143`).

Explorer: [testnet.monadvision.com](https://testnet.monadvision.com) · RPC: `https://testnet-rpc.monad.xyz`

| Contract                   | Address                                      | Explorer                                                                                   |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| OjaFactory                 | `0x8004CBD1dFc3635D3f24be8A665e181a5ADE72a0` | [View](https://testnet.monadvision.com/address/0x8004CBD1dFc3635D3f24be8A665e181a5ADE72a0) |
| OjaPoolManager             | `0x55D263705B110FF291B6117d4a25c231b2627f2A` | [View](https://testnet.monadvision.com/address/0x55D263705B110FF291B6117d4a25c231b2627f2A) |
| MockUSDC                   | `0xe313b71279e1C970c79CE01ACfD47d59d1f12AdE` | [View](https://testnet.monadvision.com/address/0xe313b71279e1C970c79CE01ACfD47d59d1f12AdE) |
| UniswapV3Factory           | `0x3D7004eC4622a369962d48EdaF8B33432105f668` | [View](https://testnet.monadvision.com/address/0x3D7004eC4622a369962d48EdaF8B33432105f668) |
| NonfungiblePositionManager | `0xfeb9BCaB27f49c58A3bC22f5997ba84c7EC0834d` | [View](https://testnet.monadvision.com/address/0xfeb9BCaB27f49c58A3bC22f5997ba84c7EC0834d) |
| Deployer                   | `0x07dA2E346ef970135C206122CF3c8E2c5CaB2372` | [View](https://testnet.monadvision.com/address/0x07dA2E346ef970135C206122CF3c8E2c5CaB2372) |

Machine-readable addresses: [`deployments/monad-testnet.json`](./deployments/monad-testnet.json)

Need testnet MON? Use the [Monad faucet](https://faucet.monad.xyz).

## Protocol

Solidity source lives in [`oja-protocol/`](./oja-protocol):

| Contract         | Role                                                                              |
| ---------------- | --------------------------------------------------------------------------------- |
| `OjaFactory`     | Admin launches an `OjaToken`, seeds its USDC pool, and manages admin/keeper roles |
| `OjaToken`       | ERC-20 representation of a tokenized asset (`USD` / `NGN` currency tag)           |
| `OjaPoolManager` | Admins and keepers add/remove liquidity and rebalance tick ranges                 |
| `MockUSDC`       | Testnet quote token (6 decimals)                                                  |
| `UniswapV3`      | Uniswap V3 factory + position manager used for asset pools                        |

## Repository layout

| Path                                                                       | What it is                                                               |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`artifacts/oja-investment-platform`](./artifacts/oja-investment-platform) | Web app — market, wallet, activity, and admin issuance UI                |
| [`artifacts/api-server`](./artifacts/api-server)                           | Express API — auth, assets, wallet balances, and on-chain mint/burn/swap |
| [`oja-protocol`](./oja-protocol)                                           | Foundry contracts, deploy scripts, and keeper bot                        |
| [`lib`](./lib)                                                             | Shared TypeScript packages (DB, OpenAPI spec, generated clients)         |

## Run locally

```bash
pnpm install

# API (port 8080)
pnpm --filter @workspace/api-server run dev

# Web app
pnpm --filter @workspace/oja-investment-platform run dev
```

Copy [`artifacts/api-server/.env.example`](./artifacts/api-server/.env.example) to `.env` and set `DATABASE_URL`, Privy keys, and the Monad contract addresses above.

Protocol tests and deploys:

```bash
cd oja-protocol
forge test -vvv
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast -vvvv
```

See [`oja-protocol/README.md`](./oja-protocol/README.md) for roles, keeper bot setup, and launch scripts.
