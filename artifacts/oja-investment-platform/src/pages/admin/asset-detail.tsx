import { useEffect, useState } from 'react'
import { ArrowLeft, Copy, ExternalLink, Sparkles } from 'lucide-react'
import { Link, useRoute } from 'wouter'
import { AssetLogo } from '@/components/AssetLogo'
import { FormAlert } from '@/components/FormAlert'
import { MintBurnModal } from '@/components/admin/MintBurnModal'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { useAuth } from '@/contexts/AuthContext'
import { applyApiFormError, getOjaErrorMessage } from '@/lib/http_requests'
import { tokensAPI, type ApiToken } from '@/lib/http_requests/tokens.api'
import { formatNgn, formatUsd, livePriceLabel, nativeTargetLabel, nativeTargetValue } from '@/lib/money'

const explorer = 'https://testnet.monadvision.com/address'
const typeLabel: Record<ApiToken['assetType'], string> = {
  nigerian_equities: 'Nigerian equities',
  us_equities: 'US equities',
  fixed_income: 'Fixed income',
  real_world_assets: 'Real-world assets',
}

export default function AdminAssetDetail({ params: routeParams }: { params?: { id?: string } }) {
  const [, matched] = useRoute('/admin/assets/:id')
  const id = routeParams?.id ?? matched?.id
  const { appUser } = useAuth()
  const [token, setToken] = useState<ApiToken | null>(null)
  const [loadError, setLoadError] = useState('')
  const [price, setPrice] = useState('')
  const [priceError, setPriceError] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState('')
  const [mintOpen, setMintOpen] = useState(false)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    if (!id) return
    tokensAPI.get(id)
      .then((row) => {
        setToken(row)
        setPrice(nativeTargetValue(row.currency, row.targetPriceNgn, row.targetPriceUsd))
        setLoadError('')
      })
      .catch((error) => setLoadError(getOjaErrorMessage(error, 'Could not open this listing.')))
  }, [id])

  async function savePrice() {
    if (!token) return
    if (!price.trim() || Number(price) <= 0) {
      setPriceError(token.currency === 'ngn'
        ? 'Set the NGN mark the keeper should hold.'
        : 'Set the USD mark the keeper should hold.')
      return
    }
    setBusy(true)
    setFormError('')
    setPriceError('')
    setNote('')
    try {
      const next = await tokensAPI.setPrice(token.id, price.trim())
      setToken(next)
      setPrice(nativeTargetValue(next.currency, next.targetPriceNgn, next.targetPriceUsd) || price)
      setNote('Target saved. The market now shows this mark; the keeper will rebalance the pool toward it.')
    } catch (error) {
      const mapped = applyApiFormError(error, 'Could not save the target price.')
      setPriceError(mapped.fields.price ?? '')
      setFormError(mapped.message)
    } finally {
      setBusy(false)
    }
  }

  async function copyValue(label: string, value: string) {
    await navigator.clipboard.writeText(value)
    setCopied(label)
    window.setTimeout(() => setCopied(''), 1400)
  }

  if (loadError) {
    return (
      <div className="page">
        <PageHeading eyebrow="Asset" title={<>Could not <em>open</em> this listing.</>} />
        <FormAlert>{loadError}</FormAlert>
        <Link href="/admin/assets" className="btn btn-quiet"><ArrowLeft size={14} /> Back to assets</Link>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="page">
        <PageHeading eyebrow="Asset" title={<>Reading the <em>listing.</em></>} description="Fetching on-chain pool marks and the keeper target." />
        <PageLoader title="Opening this listing." description="Live pool marks and the keeper target are on their way." rows={3} />
      </div>
    )
  }

  const naira = token.currency === 'ngn'
  const listed = livePriceLabel(token.currency, token.priceNgn, token.priceUsd, token.fxUsdNgn)
  const live = livePriceLabel(token.currency, token.livePriceNgn, token.livePriceUsd, token.fxUsdNgn)
  const target = nativeTargetLabel(token.currency, token.targetPriceNgn, token.targetPriceUsd)

  return (
    <div className="page">
      <Link href="/admin/assets" className="text-button token-back">
        <ArrowLeft size={14} /> All assets
      </Link>
      <PageHeading
        eyebrow={typeLabel[token.assetType]}
        title={<>{token.name}</>}
        description={token.description ?? 'A house listing, with the pool as the public mark.'}
      >
        <button className="btn btn-quiet" type="button" onClick={() => setMintOpen(true)}>Mint / burn</button>
      </PageHeading>

      <section className="token-hero reveal delay-1">
        <div className="token-hero-id">
          <AssetLogo symbol={token.symbol} logoUrl={token.logoUrl} className="token-hero-logo" />
          <div>
            <div className="eyebrow">{token.symbol}</div>
            <h2>{token.name}</h2>
            <div className="token-hero-tags">
              <span className={`status-pill status-${token.status === 'live' ? 'live' : 'draft'}`}>
                {token.status === 'live' ? 'Live' : token.status}
              </span>
              {token.category && <span className="tag">{token.category}</span>}
            </div>
          </div>
        </div>
        <div className="token-hero-live">
          <span className="label">Listed mark</span>
          <strong>{listed}</strong>
          <span>What the market shows. NGN from the listing{token.fxUsdNgn ? `, USD at ₦${token.fxUsdNgn}/USD` : ''}.</span>
        </div>
      </section>

      <div className="token-quotes subsection reveal delay-2">
        <section className="card card-pad token-quote">
          <span className="label">Naira</span>
          <strong>{formatNgn(token.priceNgn) ?? '—'}</strong>
          <p>Listed NGN mark from the token record. This is what the market shows.</p>
        </section>
        <section className="card card-pad token-quote">
          <span className="label">USDC</span>
          <strong>{formatUsd(token.priceUsd) ?? '—'}</strong>
          <p>USD equivalent of that NGN mark{token.fxUsdNgn ? ` at ₦${token.fxUsdNgn}/USD` : ''}.</p>
        </section>
      </div>

      <div className="token-grid subsection reveal delay-3">
        <section className="card card-pad">
          <div className="section-title">
            <h2>Listing facts</h2>
            <span className="label">Off-chain + chain</span>
          </div>
          {[
            ['Type', typeLabel[token.assetType]],
            ['Category', token.category ?? '—'],
            ['Currency', naira ? 'NGN' : 'USD'],
            ['Supply', token.totalSupply],
            ['Launched', token.launchedAt ? new Date(token.launchedAt).toLocaleString() : '—'],
          ].map(([label, value]) => (
            <div className="token-stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
          <p className="token-note">
            Pool mark {live}. The keeper steers the pool toward the listed NGN (or USD) target.
          </p>
        </section>

        <section className="card card-pad">
          <div className="section-title">
            <h2>Keeper target</h2>
            <span className="label">Admin only</span>
          </div>
          <p className="token-note" style={{ marginTop: 0 }}>
            {naira
              ? 'NGX names have no oracle yet. Set the NGN mark; the keeper rebalances the USDC pool toward it.'
              : 'Set the USD mark the keeper should hold in the pool.'}
          </p>
          <div className="field">
            <label htmlFor="target-price">{naira ? 'NGN target' : 'USD target'}</label>
            <div className="amount-input">
              <span>{naira ? '₦' : '$'}</span>
              <input
                id="target-price"
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value)
                  if (priceError) setPriceError('')
                  if (formError) setFormError('')
                }}
                inputMode="decimal"
                aria-invalid={Boolean(priceError)}
                aria-describedby={priceError ? 'target-price-error' : 'target-price-hint'}
                data-testid="input-target-price"
              />
            </div>
            {priceError
              ? <span id="target-price-error" className="field-error">{priceError}</span>
              : <span id="target-price-hint" className="field-hint">Current target {target ?? 'not set yet'}.</span>}
          </div>
          <FormAlert>{formError}</FormAlert>
          <button className="btn btn-primary" type="button" disabled={busy || !price.trim()} onClick={() => void savePrice()}>
            {busy ? 'Saving…' : 'Save target'}
          </button>
          {note && <p className="insight" style={{ marginTop: 16 }}>{note}</p>}
        </section>
      </div>

      <section className="card card-pad subsection reveal delay-4">
        <div className="section-title">
          <h2>On-chain</h2>
          <span className="label">Monad testnet</span>
        </div>
        {([
          ['Token', token.tokenAddress],
          ['Pool', token.poolAddress],
          ['Factory', token.factoryAddress],
        ] as const).map(([label, address]) => (
          <div className="address-row" key={label}>
            <div>
              <span className="label">{label}</span>
              <strong className="small-mono">{address ?? '—'}</strong>
            </div>
            {address ? (
              <div className="address-actions">
                <button className="icon-btn" type="button" aria-label={`Copy ${label}`} onClick={() => void copyValue(label, address)}>
                  <Copy size={14} />
                </button>
                <a className="icon-btn" href={`${explorer}/${address}`} target="_blank" rel="noreferrer" aria-label={`Open ${label}`}>
                  <ExternalLink size={14} />
                </a>
              </div>
            ) : null}
          </div>
        ))}
        {copied && <p className="muted" style={{ fontSize: 11, marginTop: 10 }}>{copied} copied.</p>}
      </section>

      {!token.tokenAddress && (
        <div className="card empty subsection">
          <Sparkles size={25} />
          <strong>Not on-chain yet</strong>
          <span>Launch this listing before minting or reading a pool price.</span>
        </div>
      )}

      {mintOpen && (
        <MintBurnModal
          asset={{
            id: token.id,
            symbol: token.symbol,
            name: token.name,
            category: token.category ?? '',
            type: typeLabel[token.assetType] as 'Nigerian equities',
            price: live,
            return: token.totalSupply,
            description: token.description ?? '',
            risk: 'Moderate',
            logoUrl: token.logoUrl ?? undefined,
            tokenAddress: token.tokenAddress ?? undefined,
            factoryAddress: token.factoryAddress ?? undefined,
            status: token.status === 'live' ? 'live' : 'draft',
            holders: 0,
            aum: token.totalSupply,
            launchedAt: token.launchedAt ?? '',
            totalSupply: token.totalSupply,
            currency: token.currency,
          }}
          myWallet={appUser?.walletAddress ?? null}
          onClose={() => setMintOpen(false)}
          onDone={(next) => {
            setToken(next)
            setMintOpen(false)
          }}
        />
      )}
    </div>
  )
}
