import { useEffect, useMemo, useState } from 'react'
import { useSendTransaction, useWallets } from '@privy-io/react-auth'
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react'
import { parseUnits, type Address } from 'viem'
import { FormAlert, formAlertFromUnknown } from '@/components/FormAlert'
import { useUsdNgnRate } from '@/hooks/useUsdNgnRate'
import { OjaApiError } from '@/lib/http_requests'
import { tokensAPI, type InvestQuote } from '@/lib/http_requests/tokens.api'
import { walletAPI, type WalletHolding, type WalletSnapshot } from '@/lib/http_requests/wallet.api'
import { approveUsdcSpender, readUsdcAllowance } from '@/lib/chain/usdc'
import { formatNgnAmount, formatTokenAmount, formatUsdAmount } from '@/lib/money'
import type { Asset } from '@/types/asset'

function isNairaAsset(asset: Asset) {
  if (asset.currency) return asset.currency === 'ngn'
  return asset.type === 'Nigerian equities' || asset.type === 'Fixed income'
}

function cashLabel(snapshot: WalletSnapshot | null, naira: boolean) {
  if (!snapshot) return '—'
  return naira ? formatNgnAmount(snapshot.cash.valueNgn) : formatUsdAmount(snapshot.cash.valueUsd)
}

function holdingForAsset(snapshot: WalletSnapshot | null, asset: Asset): WalletHolding | undefined {
  return snapshot?.holdings.find(
    (holding) => holding.tokenId === asset.id || holding.symbol.toLowerCase() === asset.symbol.toLowerCase(),
  )
}

function previewUsdc(nativeAmount: number, naira: boolean, fx: number | undefined) {
  if (!nativeAmount || !fx) return null
  const usdc = naira ? nativeAmount / fx : nativeAmount
  if (!Number.isFinite(usdc) || usdc <= 0) return null
  return usdc
}

export function InvestModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { wallets } = useWallets()
  const { sendTransaction } = useSendTransaction()
  const fxQuery = useUsdNgnRate()
  const [stage, setStage] = useState<1 | 2 | 3>(1)
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyLabel, setBusyLabel] = useState('Confirm investment')
  const [error, setError] = useState('')
  const [wallet, setWallet] = useState<WalletSnapshot | null>(null)
  const [quote, setQuote] = useState<InvestQuote | null>(null)
  const numericAmount = Number(amount || 0)
  const naira = isNairaAsset(asset)
  const currencyMark = naira ? '₦' : '$'
  const holding = holdingForAsset(wallet, asset)
  const fxRate = fxQuery.data?.rate ?? wallet?.fxUsdNgn
  const fxSource = fxQuery.data?.source ?? wallet?.fxSource ?? 'ExchangeRate-API'
  const preview = previewUsdc(numericAmount, naira, fxRate)
  const availableUsdc = wallet?.cash.balance ?? 0
  const overBudget = preview != null && wallet != null && preview > availableUsdc + 1e-8
  const embeddedWallet =
    wallets.find((item) => item.address.toLowerCase() === wallet?.wallet?.toLowerCase()) ??
    wallets.find((item) => item.walletClientType === 'privy') ??
    wallets[0]

  useEffect(() => {
    let cancelled = false
    void walletAPI
      .snapshot()
      .then((snapshot) => {
        if (!cancelled) setWallet(snapshot)
      })
      .catch(() => {
        if (!cancelled) setWallet(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const reviewLines = useMemo(() => {
    if (!quote) return []
    return [
      { label: 'Asset', value: quote.symbol },
      {
        label: 'You pay',
        value: naira ? formatNgnAmount(quote.nativeAmount) : formatUsdAmount(quote.nativeAmount),
      },
      { label: 'USDC collected', value: formatUsdAmount(quote.usdcAmount) },
      {
        label: 'USD/NGN',
        value: `${quote.fxUsdNgn.toLocaleString(undefined, { maximumFractionDigits: 2 })} · ${quote.fxSource}`,
      },
      { label: 'You receive', value: `${formatTokenAmount(quote.tokensOut)} ${quote.symbol}` },
    ]
  }, [naira, quote])

  async function ensureAllowance(nextQuote: InvestQuote) {
    const spender = (nextQuote.spender || wallet?.usdcSpender) as Address | undefined
    const usdc = (nextQuote.usdcAddress || wallet?.cash.address) as Address | undefined
    const owner = (embeddedWallet?.address || wallet?.wallet) as Address | undefined
    if (!spender || !usdc || !owner || !embeddedWallet) {
      throw new Error('Connect your wallet to approve USDC.')
    }
    const needed = parseUnits(nextQuote.usdcAmount, 6)
    const allowance = await readUsdcAllowance(owner, spender, usdc)
    if (allowance >= needed) return
    setBusyLabel('Approve USDC…')
    await approveUsdcSpender({
      sendTransaction,
      wallet: embeddedWallet,
      usdc,
      spender,
    })
  }

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      const nextQuote = quote ?? (await tokensAPI.quote(asset.id, amount))
      setQuote(nextQuote)
      await ensureAllowance(nextQuote)
      setBusyLabel('Collecting USDC…')
      await tokensAPI.swap(asset.id, amount)
      setStage(3)
    } catch (err) {
      if (err instanceof OjaApiError && err.code === 'USDC_APPROVAL_REQUIRED') {
        try {
          const nextQuote = quote ?? (await tokensAPI.quote(asset.id, amount))
          await ensureAllowance(nextQuote)
          setBusyLabel('Collecting USDC…')
          await tokensAPI.swap(asset.id, amount)
          setStage(3)
          return
        } catch (retryErr) {
          setError(formAlertFromUnknown(retryErr))
          return
        }
      }
      setError(formAlertFromUnknown(err))
    } finally {
      setBusy(false)
      setBusyLabel('Confirm investment')
    }
  }

  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label={`Invest in ${asset.name}`} data-testid="modal-invest">
      <div className="modal">
        {stage === 3 ? (
          <div className="success-state">
            <div className="success-check"><Check size={27} /></div>
            <h2>Investment confirmed</h2>
            <p>Your USDC was collected and {asset.name} has been added to your wallet.</p>
            <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={onClose} data-testid="button-close-invest-success">Return to market</button>
          </div>
        ) : (
          <>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{stage === 1 ? 'Set your position' : 'Review order'}</div>
                <h2>{stage === 1 ? `Invest in ${asset.name}` : 'One calm check'}</h2>
                <p>{stage === 1 ? 'Choose an amount you’re comfortable holding for the long term.' : 'Please make sure everything looks right before placing your order.'}</p>
              </div>
              <button className="close-btn" onClick={onClose} aria-label="Close investment modal" data-testid="button-close-invest"><X size={15} /></button>
            </div>
            {stage === 1 ? (
              <>
                <div className="field">
                  <label htmlFor="invest-amount">Investment amount</label>
                  <div className="amount-input">
                    <span>{currencyMark}</span>
                    <input
                      id="invest-amount"
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      data-testid="input-invest-amount"
                    />
                  </div>
                </div>
                <div className="review-box">
                  <div className="review-line">
                    <span>Available to invest</span>
                    <strong data-testid="text-invest-available">{cashLabel(wallet, naira)}</strong>
                  </div>
                  <div className="review-line">
                    <span>Current {asset.symbol} holding</span>
                    <strong data-testid="text-invest-holding">
                      {holding
                        ? `${formatTokenAmount(holding.balance)} · ${naira ? formatNgnAmount(holding.valueNgn) : formatUsdAmount(holding.valueUsd)}`
                        : 'None yet'}
                    </strong>
                  </div>
                  <div className="review-line">
                    <span>USDC to collect</span>
                    <strong data-testid="text-invest-usdc">
                      {preview != null ? formatUsdAmount(preview) : '—'}
                    </strong>
                  </div>
                  <div className="review-line">
                    <span>USD/NGN</span>
                    <strong data-testid="text-invest-fx">
                      {fxRate
                        ? `${fxRate.toLocaleString(undefined, { maximumFractionDigits: 2 })} · ${fxSource}`
                        : fxQuery.isError
                          ? 'Rate unavailable'
                          : 'Loading rate…'}
                    </strong>
                  </div>
                </div>
                {overBudget && (
                  <p className="field-error" role="alert" style={{ marginTop: -6, marginBottom: 14 }}>
                    That amount is above your available USDC.
                  </p>
                )}
                <button
                  className="btn btn-primary btn-block"
                  disabled={!numericAmount || overBudget}
                  onClick={async () => {
                    setError('')
                    try {
                      const next = await tokensAPI.quote(asset.id, amount)
                      setQuote(next)
                      setStage(2)
                    } catch (err) {
                      setError(formAlertFromUnknown(err))
                    }
                  }}
                  style={{ opacity: numericAmount && !overBudget ? 1 : 0.52 }}
                  data-testid="button-review-investment"
                >
                  Review investment <ChevronRight size={15} />
                </button>
                {error && <FormAlert>{error}</FormAlert>}
              </>
            ) : (
              <>
                <div className="review-box">
                  {reviewLines.map((line) => (
                    <div className="review-line" key={line.label}>
                      <span>{line.label}</span>
                      <strong>{line.value}</strong>
                    </div>
                  ))}
                  {wallet && quote && (
                    <div className="review-line">
                      <span>Cash after order</span>
                      <strong>
                        {naira
                          ? formatNgnAmount(wallet.cash.valueNgn - Number(quote.nativeAmount))
                          : formatUsdAmount(wallet.cash.valueUsd - Number(quote.usdcAmount))}
                      </strong>
                    </div>
                  )}
                </div>
                {error && <FormAlert>{error}</FormAlert>}
                <div className="modal-actions">
                  <button className="btn btn-quiet" onClick={() => setStage(1)} data-testid="button-edit-investment">
                    <ArrowLeft size={14} /> Edit
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => void confirm()}
                    data-testid="button-confirm-investment"
                  >
                    {busy ? busyLabel : 'Confirm investment'}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
