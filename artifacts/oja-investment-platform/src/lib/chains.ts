import { defineChain } from 'viem'

export const monad = defineChain({
  id: 143,
  name: 'Monad',
  nativeCurrency: {
    name: 'Monad',
    symbol: 'MON',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.monad.xyz', 'https://rpc1.monad.xyz'],
      webSocket: ['wss://rpc.monad.xyz', 'wss://rpc1.monad.xyz'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Monadscan',
      url: 'https://monadscan.com',
    },
  },
})

export const MONAD_TESTNET_CHAIN_ID = 10143
export const MONAD_TESTNET_CAIP2 = `eip155:${MONAD_TESTNET_CHAIN_ID}` as const

export function isMonadTestnetChain(chainId: string | number | undefined) {
  if (chainId == null) return false
  const value = String(chainId).toLowerCase()
  return (
    value === String(MONAD_TESTNET_CHAIN_ID) ||
    value === MONAD_TESTNET_CAIP2 ||
    value === '0x2797'
  )
}

export const monadTestnet = defineChain({
  id: MONAD_TESTNET_CHAIN_ID,
  name: 'Monad Testnet',
  nativeCurrency: {
    name: 'Monad',
    symbol: 'MON',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [
        'https://testnet-rpc.monad.xyz',
        'https://rpc-testnet.monadinfra.com',
      ],
      webSocket: [
        'wss://testnet-rpc.monad.xyz',
        'wss://rpc-testnet.monadinfra.com',
      ],
    },
  },
  blockExplorers: {
    default: {
      name: 'Monadscan',
      url: 'https://testnet.monadscan.com',
    },
    monadvision: {
      name: 'MonadVision',
      url: 'https://testnet.monadvision.com',
    },
  },
  testnet: true,
})
