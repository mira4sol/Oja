import { ojaFetchData } from './client'

export type ApiToken = {
  id: string
  name: string
  symbol: string
  decimals: number
  totalSupply: string
  currency: 'ngn' | 'usd'
  assetType: 'nigerian_equities' | 'us_equities' | 'fixed_income' | 'real_world_assets'
  category: string | null
  description: string | null
  logoUrl: string | null
  status: string
  priceNgn: string | null
  priceUsd: string | null
  tokenAddress: string | null
  poolAddress: string | null
  factoryAddress: string | null
  chainId: number | null
  launchedAt: string | null
  fxUsdNgn?: number
  targetPriceNgn?: string | null
  targetPriceUsd?: string | null
  targetPriceUpdatedAt?: string | null
  livePriceNgn?: string | null
  livePriceUsd?: string | null
}

export type LaunchTokenBody = {
  name: string
  symbol: string
  type: 'Nigerian equities' | 'US equities' | 'Fixed income' | 'Real-world assets'
  category: string
  description: string
  imageUrl: string
  amount: string
  currency?: 'ngn' | 'usd'
  risk?: string
  price: string
}

export type InvestQuote = {
  tokenId: string
  symbol: string
  currency: 'ngn' | 'usd'
  nativeAmount: string
  usdcAmount: string
  tokensOut: string
  fxUsdNgn: number
  fxSource: string
  fxFetchedAt: string
  usdcAddress: string
  spender: string
  factoryAddress: string
}

export const tokensAPI = {
  list: () => ojaFetchData<ApiToken[]>('/tokens', { method: 'GET' }),
  get: (id: string) => ojaFetchData<ApiToken>(`/tokens/${id}`, { method: 'GET' }),
  launch: (body: LaunchTokenBody) =>
    ojaFetchData<{ token: ApiToken; txHash: string }>('/tokens', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  setPrice: (id: string, price: string) =>
    ojaFetchData<ApiToken>(`/tokens/${id}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ price }),
    }),
  mint: (id: string, wallet: string, amount: string) =>
    ojaFetchData<{ txHash: string; token: ApiToken }>(`/tokens/${id}/mint`, {
      method: 'POST',
      body: JSON.stringify({ wallet, amount }),
    }),
  burn: (id: string, wallet: string, amount: string) =>
    ojaFetchData<{ txHash: string; token: ApiToken }>(`/tokens/${id}/burn`, {
      method: 'POST',
      body: JSON.stringify({ wallet, amount }),
    }),
  swap: (id: string, amount: string, recipient?: string) =>
    ojaFetchData<InvestQuote & { txHash: string }>(`/tokens/${id}/swap`, {
      method: 'POST',
      body: JSON.stringify({ amount, recipient }),
    }),
  quote: (id: string, amount: string) =>
    ojaFetchData<InvestQuote>(`/tokens/${id}/quote?amount=${encodeURIComponent(amount)}`, {
      method: 'GET',
    }),
}

