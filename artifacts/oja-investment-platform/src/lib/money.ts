export function formatNgn(value?: string | number | null) {
  const n = Number(value)
  if (value == null || value === '' || Number.isNaN(n) || n <= 0) return null
  return `₦${n.toLocaleString(undefined, { maximumFractionDigits: n >= 1 ? 2 : 4 })}`
}

export function formatUsd(value?: string | number | null) {
  const n = Number(value)
  if (value == null || value === '' || Number.isNaN(n) || n <= 0) return null
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: n >= 1 ? 2 : 4 })}`
}

export function formatNgnAmount(value?: number | string | null) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '₦0.00'
  return `₦${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatUsdAmount(value?: number | string | null) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '$0.00'
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatTokenAmount(value?: number | string | null) {
  const n = Number(value)
  if (!Number.isFinite(n) || n === 0) return '0'
  const digits = n >= 1 ? 4 : 6
  return n.toLocaleString(undefined, { maximumFractionDigits: digits })
}

export function livePriceLabel(
  currency: 'ngn' | 'usd',
  priceNgn?: string | null,
  priceUsd?: string | null,
  fxUsdNgn?: number | null,
) {
  const fx = Number(fxUsdNgn)
  const ngnN = Number(priceNgn)
  const usdN = Number(priceUsd)
  const hasNgn = priceNgn != null && priceNgn !== '' && Number.isFinite(ngnN) && ngnN > 0
  const hasUsd = priceUsd != null && priceUsd !== '' && Number.isFinite(usdN) && usdN > 0
  const mirroredNgn = hasNgn ? priceNgn : fx > 0 && hasUsd ? String(usdN * fx) : priceNgn
  const mirroredUsd = hasUsd ? priceUsd : fx > 0 && hasNgn ? String(ngnN / fx) : priceUsd
  const ngn = formatNgn(mirroredNgn)
  const usd = formatUsd(mirroredUsd)
  if (currency === 'usd') {
    return [usd, ngn].filter(Boolean).join(' · ') || '—'
  }
  return [ngn, usd ? `${usd} USDC` : null].filter(Boolean).join(' · ') || '—'
}

export function nativeTargetValue(currency: 'ngn' | 'usd', targetNgn?: string | null, targetUsd?: string | null) {
  const raw = currency === 'ngn' ? targetNgn : targetUsd
  if (raw == null || raw === '') return ''
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return ''
  return String(n)
}

export function nativeTargetLabel(currency: 'ngn' | 'usd', targetNgn?: string | null, targetUsd?: string | null) {
  return currency === 'ngn' ? formatNgn(targetNgn) : formatUsd(targetUsd)
}
