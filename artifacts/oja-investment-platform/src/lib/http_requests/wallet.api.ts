import { ojaFetchData } from './client'

export type WalletAssetType =
  | 'nigerian_equities'
  | 'us_equities'
  | 'fixed_income'
  | 'real_world_assets'

export type WalletCash = {
  symbol: string
  name: string
  address: string
  decimals: number
  kind: 'mock' | 'native'
  balance: number
  balanceRaw: string
  valueUsd: number
  valueNgn: number
}

export type WalletHolding = {
  tokenId: string
  name: string
  symbol: string
  logoUrl: string | null
  currency: 'ngn' | 'usd'
  assetType: WalletAssetType
  category: string | null
  description: string | null
  tokenAddress: string
  decimals: number
  balance: number
  balanceRaw: string
  priceUsd: number | null
  priceNgn: number | null
  valueUsd: number
  valueNgn: number
}

export type WalletAllocation = {
  key: string
  label: string
  color: string
  valueUsd: number
  valueNgn: number
  pct: number
}

export type WalletSnapshot = {
  wallet: string | null
  chainId: number
  fxUsdNgn: number
  fxSource: string
  fxFetchedAt: string
  usdcSpender: string | null
  factoryAddress: string | null
  cash: WalletCash
  holdings: WalletHolding[]
  allocation: WalletAllocation[]
  totals: { usd: number; ngn: number }
  unrecognized: string[]
}

export const walletAPI = {
  snapshot: () => ojaFetchData<WalletSnapshot>('/wallet', { method: 'GET' }),
  holdings: (addresses: string[]) =>
    ojaFetchData<WalletSnapshot>('/wallet/holdings', {
      method: 'POST',
      body: JSON.stringify({ addresses }),
    }),
}
