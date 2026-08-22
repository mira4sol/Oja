import {
  createPublicClient,
  encodeFunctionData,
  erc20Abi,
  http,
  maxUint256,
  type Address,
  type Chain,
  type Hex,
} from 'viem'
import { isMonadTestnetChain, monadTestnet } from '@/lib/chains'

export type SendSponsoredTransaction = (
  input: {
    to?: string
    data?: string
    chainId?: number
    value?: number | string
  },
  options?: { sponsor?: boolean; address?: string },
) => Promise<{ hash: Hex }>

type SwitchableWallet = {
  address: string
  chainId?: string
  switchChain?: (chainId: number) => Promise<void>
}

export async function readUsdcAllowance(
  owner: Address,
  spender: Address,
  usdc: Address,
  chain: Chain = monadTestnet,
) {
  const publicClient = createPublicClient({
    chain,
    transport: http(chain.rpcUrls.default.http[0]),
  })
  return publicClient.readContract({
    address: usdc,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [owner, spender],
  })
}

export async function ensureWalletOnMonadTestnet(wallet: SwitchableWallet) {
  if (isMonadTestnetChain(wallet.chainId)) return
  if (!wallet.switchChain) {
    throw new Error('Switch your wallet to Monad Testnet to continue.')
  }
  await wallet.switchChain(monadTestnet.id)
}

export async function approveUsdcSpender(params: {
  sendTransaction: SendSponsoredTransaction
  wallet: SwitchableWallet
  usdc: Address
  spender: Address
  chain?: Chain
}) {
  const chain = params.chain ?? monadTestnet
  await ensureWalletOnMonadTestnet(params.wallet)

  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [params.spender, maxUint256],
  })

  const { hash } = await params.sendTransaction(
    {
      to: params.usdc,
      data,
      chainId: chain.id,
      value: 0,
    },
    {
      sponsor: true,
      address: params.wallet.address,
    },
  )

  const publicClient = createPublicClient({
    chain,
    transport: http(chain.rpcUrls.default.http[0]),
  })
  await publicClient.waitForTransactionReceipt({ hash })
  return hash
}
