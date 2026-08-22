import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronRight, Eye, Plus, SlidersHorizontal, Wallet as WalletIcon } from 'lucide-react'
import { Link } from 'wouter'
import { AssetDetail } from '@/components/AssetDetail'
import { AssetLogo } from '@/components/AssetLogo'
import { DepositModal } from '@/components/DepositModal'
import { FormAlert } from '@/components/FormAlert'
import { InvestModal } from '@/components/InvestModal'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { useAuth } from '@/contexts/AuthContext'
import { getOjaErrorMessage } from '@/lib/http_requests'
import { walletAPI, type WalletHolding, type WalletSnapshot } from '@/lib/http_requests/wallet.api'
import { formatNgnAmount, formatTokenAmount, formatUsdAmount, livePriceLabel } from '@/lib/money'
import type { Asset } from '@/types/asset'

const typeLabel: Record<WalletHolding['assetType'], Asset['type']> = {
  nigerian_equities: 'Nigerian equities',
  us_equities: 'US equities',
  fixed_income: 'Fixed income',
  real_world_assets: 'Real-world assets',
}

function toAsset(holding: WalletHolding, fxUsdNgn?: number): Asset {
  return {
    id: holding.tokenId,
    symbol: holding.symbol,
    name: holding.name,
    category: holding.category ?? '',
    type: typeLabel[holding.assetType],
    price: livePriceLabel(
      holding.currency,
      holding.priceNgn != null ? String(holding.priceNgn) : null,
      holding.priceUsd != null ? String(holding.priceUsd) : null,
      fxUsdNgn,
    ),
    return: '',
    description: holding.description ?? '',
    risk: 'Moderate',
    logoUrl: holding.logoUrl ?? undefined,
    tokenAddress: holding.tokenAddress,
    currency: holding.currency,
  }
}

function money(currency: 'NGN' | 'USD', ngn: number, usd: number) {
  return currency === 'NGN' ? formatNgnAmount(ngn) : formatUsdAmount(usd)
}

export default function Wallet() {
  const { appUser } = useAuth()
  const [depositOpen, setDepositOpen] = useState(false)
  const [currency, setCurrency] = useState<'NGN' | 'USD'>('NGN')
  const [allocationHint, setAllocationHint] = useState(false)
  const [snapshot, setSnapshot] = useState<WalletSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState<WalletHolding | null>(null)
  const [investAsset, setInvestAsset] = useState<Asset | null>(null)

  useEffect(() => {
    setLoading(true)
    walletAPI
      .snapshot()
      .then((data) => {
        setSnapshot(data)
        setLoadError('')
      })
      .catch((error) => setLoadError(getOjaErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [appUser?.walletAddress])

  const holdings = snapshot?.holdings ?? []
  const allocation = snapshot?.allocation ?? []
  const cash = snapshot?.cash
  const selectedAsset = selected ? toAsset(selected, snapshot?.fxUsdNgn) : null

  return (
    <div className="page">
      <PageHeading
        eyebrow="Your wallet"
        title={
          <>
            Capital, <em>in place.</em>
          </>
        }
        description="A clear view of what you own and where it sits."
      >
        <button className="btn btn-primary" onClick={() => setDepositOpen(true)} data-testid="button-open-deposit">
          <Plus size={15} /> Fund wallet
        </button>
      </PageHeading>
      {loadError && <FormAlert>{loadError}</FormAlert>}
      {loading ? (
        <PageLoader title="Reading your wallet." description="Matching on-chain balances to listed Oja assets." rows={5} />
      ) : (
        <>
          <section className="card wallet-hero reveal delay-1">
            <div>
              <div className="label">Total portfolio value</div>
              <span className="money">{money(currency, snapshot?.totals.ngn ?? 0, snapshot?.totals.usd ?? 0)}</span>
              {snapshot ? (
                <span className="wallet-fx">
                  USD/NGN {snapshot.fxUsdNgn.toLocaleString(undefined, { maximumFractionDigits: 2 })} · {snapshot.fxSource}
                </span>
              ) : null}
            </div>
            <div className="actions">
              <button
                className="btn btn-white"
                onClick={() => setCurrency(currency === 'NGN' ? 'USD' : 'NGN')}
                data-testid="button-toggle-wallet-currency"
              >
                {currency === 'NGN' ? 'Show USD view' : 'Show NGN view'}
              </button>
              <button
                className="btn"
                style={{ color: 'white', background: 'rgba(255,255,255,.12)' }}
                onClick={() => setDepositOpen(true)}
                data-testid="button-wallet-deposit"
              >
                <Plus size={15} /> Deposit
              </button>
            </div>
          </section>
          <div className="grid grid-two subsection">
            <section className="card card-pad reveal delay-2">
              <div className="section-title">
                <h2>Allocation</h2>
                <button
                  className="icon-btn"
                  aria-label="Allocation settings"
                  onClick={() => setAllocationHint((open) => !open)}
                  data-testid="button-allocation-settings"
                >
                  <SlidersHorizontal size={16} />
                </button>
              </div>
              <div className="allocation" data-testid="chart-allocation">
                {allocation.length ? (
                  allocation.map((slice) => (
                    <span key={slice.key} style={{ width: `${Math.max(slice.pct, 1)}%`, background: slice.color }} />
                  ))
                ) : (
                  <span style={{ width: '100%', background: '#e4e1f1' }} />
                )}
              </div>
              <div className="legend" style={{ marginTop: 23 }}>
                {allocation.length ? (
                  allocation.map((slice) => (
                    <div className="legend-row" key={slice.key}>
                      <span>
                        <i className="dot" style={{ background: slice.color }} />
                        {slice.label}
                      </span>
                      <b>{money(currency, slice.valueNgn, slice.valueUsd)}</b>
                    </div>
                  ))
                ) : (
                  <div className="legend-row">
                    <span>
                      <i className="dot" style={{ background: '#e4e1f1' }} />
                      No positions yet
                    </span>
                    <b>{money(currency, 0, 0)}</b>
                  </div>
                )}
              </div>
              {allocationHint && (
                <div className="insight" style={{ marginTop: 20 }} data-testid="text-allocation-explanation">
                  Allocation uses live pool marks for Oja tokens and 1 USDC = $1, converted with the latest USD/NGN rate.
                </div>
              )}
            </section>
            <section className="card card-pad reveal delay-3">
              <div className="section-title">
                <h2>Available to invest</h2>
                <Eye size={16} color="#aaa0ff" />
              </div>
              <div className="money" data-testid="text-available-balance">
                {money(currency, cash?.valueNgn ?? 0, cash?.valueUsd ?? 0)}
              </div>
              <p className="muted" style={{ fontSize: 11, lineHeight: 1.5, margin: '8px 0 19px' }}>
                {cash?.kind === 'native' ? 'USDC' : 'Mock USDC'} ready for your next considered move.
              </p>
              <button className="btn btn-light btn-block" onClick={() => setDepositOpen(true)} data-testid="button-add-cash">
                Add cash to wallet <ArrowUpRight size={14} />
              </button>
            </section>
          </div>
          <section className="card card-pad subsection reveal delay-4">
            <div className="section-title">
              <h2>Holdings</h2>
              <span className="label">
                {holdings.length} {holdings.length === 1 ? 'position' : 'positions'}
              </span>
            </div>
            {holdings.length ? (
              <>
                <div className="holding-row label">
                  <span>Asset</span>
                  <span>Units</span>
                  <span>Value</span>
                  <span>Price</span>
                  <span />
                </div>
                {holdings.map((holding) => (
                  <div className="holding-row" key={holding.tokenAddress} data-testid={`row-holding-${holding.symbol.toLowerCase()}`}>
                    <div className="holding-name">
                      <AssetLogo symbol={holding.symbol} logoUrl={holding.logoUrl} />
                      <div>
                        <strong>{holding.name}</strong>
                        <span>{holding.symbol}</span>
                      </div>
                    </div>
                    <span className="small-mono muted">{formatTokenAmount(holding.balance)}</span>
                    <span className="small-mono">{money(currency, holding.valueNgn, holding.valueUsd)}</span>
                    <span className="small-mono muted">
                      {livePriceLabel(
                        holding.currency,
                        holding.priceNgn != null ? String(holding.priceNgn) : null,
                        holding.priceUsd != null ? String(holding.priceUsd) : null,
                        snapshot?.fxUsdNgn,
                      )}
                    </span>
                    <button
                      className="icon-btn"
                      aria-label={`View ${holding.name}`}
                      onClick={() => setSelected(holding)}
                      data-testid={`button-view-holding-${holding.symbol.toLowerCase()}`}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <div className="empty" style={{ padding: '36px 12px' }}>
                <WalletIcon size={25} />
                <strong>{appUser?.walletAddress ? 'No Oja positions yet' : 'No wallet connected'}</strong>
                <span>
                  {appUser?.walletAddress
                    ? 'Listed Oja tokens you hold will appear here. Cash shows above as available to invest.'
                    : 'Connect a wallet to read your on-chain balances.'}
                </span>
                <Link href="/market" className="btn btn-light" style={{ marginTop: 16 }} data-testid="link-wallet-market">
                  Explore the market <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </section>
        </>
      )}
      {depositOpen && <DepositModal onClose={() => setDepositOpen(false)} />}
      {selectedAsset && selected && (
        <AssetDetail
          asset={selectedAsset}
          onClose={() => setSelected(null)}
          onInvest={() => {
            setSelected(null)
            setInvestAsset(selectedAsset)
          }}
        />
      )}
      {investAsset && <InvestModal asset={investAsset} onClose={() => setInvestAsset(null)} />}
    </div>
  )
}
