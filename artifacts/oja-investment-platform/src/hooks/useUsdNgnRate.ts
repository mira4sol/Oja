import { useQuery } from '@tanstack/react-query'
import { fetchUsdNgnFromExchangeRateApi, fxAPI, type UsdNgnQuote } from '@/lib/http_requests/fx.api'

export const USD_NGN_QUERY_KEY = ['fx', 'usd-ngn'] as const

const REFETCH_MS = 5 * 60 * 1000

async function loadUsdNgnRate(): Promise<UsdNgnQuote> {
  try {
    return await fetchUsdNgnFromExchangeRateApi()
  } catch {
    return fxAPI.get()
  }
}

export function useUsdNgnRate() {
  return useQuery({
    queryKey: USD_NGN_QUERY_KEY,
    queryFn: loadUsdNgnRate,
    refetchInterval: REFETCH_MS,
    staleTime: 60_000,
    retry: 2,
  })
}
