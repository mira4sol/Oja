# Oja Protocol

Tokenized local-asset protocol for the Abuja Monad Blitz. Admins launch on-chain representations of Nigerian assets (for example oMTN, oZENITH), seed a MockUSDC pool, and a keeper bot holds the peg against an off-chain price feed.

Network: **Monad Testnet** (chain ID `10143`)
Toolchain: Foundry (`forge`, `cast`)

## Architecture

- `OjaFactory` — admin launches an `OjaToken` and seeds its pool. Deploys `MockUSDC` in the constructor (1B USDC, 6 decimals, minted to admin).
- `OjaToken` — ERC-20 with an immutable `USD` / `NGN` currency tag. Open to buy unless the recipient is blacklisted.
- `OjaPoolManager` — admin and keeper add/remove liquidity and rebalance the tick range.
- `MockUSDC` — testnet quote token.
- `src/mocks/MockUniswapV3.sol` — Uniswap V3-compatible factory + position manager. Official Uniswap V3 is not deployed on the current Monad testnet, so deploy scripts fall back to these mocks.

## Setup

```bash
cp .env.example .env
# set PRIVATE_KEY and KEEPER_WALLET (can be the same testnet wallet)
```

Fund the wallet with testnet MON from [https://faucet.monad.xyz](https://faucet.monad.xyz).

## Test

```bash
forge test -vvv
```

## Live on Monad Testnet (chain 10143)

| Contract | Address |
| --- | --- |
| OjaFactory | [`0xb1A57dE210b26332f5799f6000c07316336786d3`](https://testnet.monadvision.com/address/0xb1A57dE210b26332f5799f6000c07316336786d3) |
| OjaPoolManager | [`0x0F648Cd1BF682C26c7ecE1a12cF3E892BA90639f`](https://testnet.monadvision.com/address/0x0F648Cd1BF682C26c7ecE1a12cF3E892BA90639f) |
| MockUSDC | [`0x1C8eDeD846DFc61966706C97C168555742636B22`](https://testnet.monadvision.com/address/0x1C8eDeD846DFc61966706C97C168555742636B22) |
| oMTN token | [`0x890564d9Ff37f0c94107f7370dbf8BD832A808c3`](https://testnet.monadvision.com/address/0x890564d9Ff37f0c94107f7370dbf8BD832A808c3) |
| oMTN / USDC pool | [`0xdfE8A21F7938E664A6f2cbE71Be6e6d1F6616b62`](https://testnet.monadvision.com/address/0xdfE8A21F7938E664A6f2cbE71Be6e6d1F6616b62) |

See `deployments/monad-testnet.json` for the full address set.

## Deploy to Monad testnet

```bash
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast -vvvv
```

Save the printed addresses into `.env`:

```
OJA_FACTORY_ADDRESS=...
OJA_POOL_MANAGER_ADDRESS=...
MOCK_USDC_ADDRESS=...
```

Launch the first asset (oMTN):

```bash
forge script script/LaunchAsset.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast -vvvv
```

Read pool state:

```bash
forge script script/VerifyPool.s.sol --rpc-url https://testnet-rpc.monad.xyz
```

## Keeper bot

```bash
cd keeper-bot
cp .env.example .env   # or reuse the repo-root .env
npm install
npm run price-server   # mock price feed on :8787
npm run start          # poll + rebalance
```

## Access control

Roles live on `OjaFactory`. You can add or remove any number of admins and keeper wallets. The last admin cannot be removed.

| Action | Admin | Keeper | Anyone |
| --- | --- | --- | --- |
| Add / remove admin or keeper | yes | no | no |
| Launch asset + pool | yes | no | no |
| Rebalance / add / remove liquidity / collect fees | yes | yes | no |
| Blacklist buyer | yes | no | no |
| Buy / receive token | yes | yes | yes, unless blacklisted |

### Privy dashboard admins

After a user signs up with Privy, take their embedded wallet address and grant admin (or keeper) on-chain. The dashboard should gate UI with `isAdmin(address)` / `isKeeper(address)` and send txs from that Privy wallet.

```bash
# Grant a Privy wallet admin
ROLE=admin ACTION=add ACCOUNT=0xPrivyWallet \
  forge script script/ManageRoles.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast

# Grant a keeper bot
ROLE=keeper ACTION=add ACCOUNT=0xKeeperBot \
  forge script script/ManageRoles.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast

# Revoke
ROLE=admin ACTION=remove ACCOUNT=0xPrivyWallet \
  forge script script/ManageRoles.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast
```

Or with cast, from any existing admin key:

```bash
cast send $OJA_FACTORY "addAdmin(address)" $PRIVY_WALLET --rpc-url $RPC --private-key $PRIVATE_KEY
cast send $OJA_FACTORY "removeAdmin(address)" $PRIVY_WALLET --rpc-url $RPC --private-key $PRIVATE_KEY
cast send $OJA_FACTORY "addKeeper(address)" $KEEPER --rpc-url $RPC --private-key $PRIVATE_KEY
cast send $OJA_FACTORY "removeKeeper(address)" $KEEPER --rpc-url $RPC --private-key $PRIVATE_KEY

cast call $OJA_FACTORY "isAdmin(address)(bool)" $PRIVY_WALLET --rpc-url $RPC
cast call $OJA_FACTORY "getAdmins()(address[])" --rpc-url $RPC
cast call $OJA_FACTORY "getKeepers()(address[])" --rpc-url $RPC
```
