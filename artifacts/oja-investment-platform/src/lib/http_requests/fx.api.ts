import { ojaFetchData } from './client'

export type UsdNgnQuote = {
  rate: number
  source: string
  fetchedAt: string
}

export const FX_ER_API_URL = 'https://open.er-api.com/v6/latest/USD'

export const fxAPI = {
  get: () => ojaFetchData<UsdNgnQuote>('/fx', { method: 'GET' }),
}

export async function fetchUsdNgnFromExchangeRateApi(): Promise<UsdNgnQuote> {
  const response = await fetch(FX_ER_API_URL, { headers: { accept: 'application/json' } })
  if (!response.ok) {
    throw new Error(`FX ${response.status}`)
  }
  const payload = (await response.json()) as {
    result?: string
    rates?: { NGN?: number }
  }
  const rate = Number(payload?.rates?.NGN)
  if (payload?.result !== 'success' || !Number.isFinite(rate) || rate < 100 || rate > 10_000) {
    throw new Error('FX quote missing NGN')
  }
  return {
    rate,
    source: 'ExchangeRate-API',
    fetchedAt: new Date().toISOString(),
  }
}
