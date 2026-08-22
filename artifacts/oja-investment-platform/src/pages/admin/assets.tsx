import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Sparkles } from 'lucide-react'
import { LaunchAssetModal } from '@/components/admin/LaunchAssetModal'
import { MintBurnModal } from '@/components/admin/MintBurnModal'
import { AssetLogo } from '@/components/AssetLogo'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { FormAlert } from '@/components/FormAlert'
import { tokensAPI, type ApiToken } from '@/lib/http_requests/tokens.api'
import { getOjaErrorMessage } from '@/lib/http_requests'
import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'wouter'
import { livePriceLabel } from '@/lib/money'
import type { AdminAsset, AssetStatus } from '@/types/admin'

const typeLabel: Record<ApiToken['assetType'], AdminAsset['type']> = {
  nigerian_equities: 'Nigerian equities',
  us_equities: 'US equities',
  fixed_income: 'Fixed income',
  real_world_assets: 'Real-world assets',
}

function formatSupply(value?: string) {
  const asNumber = Number(value)
  if (!value || Number.isNaN(asNumber)) return '—'
  return asNumber.toLocaleString()
}

function toAdminAsset(token: ApiToken): AdminAsset {
  return {
    id: token.id,
    symbol: token.symbol,
    name: token.name,
    category: token.category ?? '',
    type: typeLabel[token.assetType],
    price: livePriceLabel(token.currency, token.priceNgn, token.priceUsd, token.fxUsdNgn),
    return: token.totalSupply,
    description: token.description ?? '',
    risk: 'Moderate',
    logoUrl: token.logoUrl ?? undefined,
    tokenAddress: token.tokenAddress ?? undefined,
    factoryAddress: token.factoryAddress ?? undefined,
    status: token.status === 'live' ? 'live' : token.status === 'draft' ? 'draft' : 'coming',
    holders: 0,
    aum: formatSupply(token.totalSupply),
    launchedAt: token.launchedAt ? new Date(token.launchedAt).toLocaleDateString() : 'Today',
    totalSupply: token.totalSupply,
    currency: token.currency,
  }
}

const statusFilters: Array<'All' | AssetStatus> = ['All', 'live', 'coming', 'draft']
const typeFilters = ['All types', 'Nigerian equities', 'US equities', 'Fixed income', 'Real-world assets']

function statusLabel(status: AssetStatus) {
  if (status === 'live') return 'Live'
  if (status === 'coming') return 'Coming soon'
  return 'Draft'
}

export default function AdminAssets() {
  const { appUser } = useAuth()
  const [assets, setAssets] = useState<AdminAsset[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<(typeof statusFilters)[number]>('All')
  const [type, setType] = useState('All types')
  const [launchOpen, setLaunchOpen] = useState(false)
  const [actionAsset, setActionAsset] = useState<AdminAsset | null>(null)
  const [note, setNote] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    tokensAPI.list()
      .then((rows) => {
        setAssets(rows.map(toAdminAsset))
        setLoadError('')
      })
      .catch((error) => setLoadError(getOjaErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(
    () =>
      assets.filter((asset) => {
        const matchesQuery = `${asset.name} ${asset.symbol} ${asset.category}`.toLowerCase().includes(query.toLowerCase())
        const matchesStatus = status === 'All' || asset.status === status
        const matchesType = type === 'All types' || asset.type === type
        return matchesQuery && matchesStatus && matchesType
      }),
    [assets, query, status, type],
  )

  return (
    <div className="page">
      <PageHeading
        eyebrow="The market you keep"
        title={<>What the house <em>offers.</em></>}
        description="Every listing investors can hold, and the ones still waiting."
      >
        <button className="btn btn-primary" type="button" onClick={() => setLaunchOpen(true)} data-testid="button-open-launch">
          <Plus size={15} /> Launch asset
        </button>
      </PageHeading>
      <div className="market-controls reveal delay-1">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search name, symbol, or sector"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid="input-admin-asset-search"
          />
        </div>
        <div className="filter-row">
          {statusFilters.map((item) => (
            <button
              key={item}
              className={`filter-btn ${status === item ? 'active' : ''}`}
              type="button"
              onClick={() => setStatus(item)}
              data-testid={`button-asset-status-${item}`}
            >
              {item === 'All' ? 'All' : statusLabel(item)}
            </button>
          ))}
        </div>
      </div>
      <div className="filter-row reveal delay-2" style={{ marginBottom: 20 }}>
        {typeFilters.map((item) => (
          <button
            key={item}
            className={`filter-btn ${type === item ? 'active' : ''}`}
            type="button"
            onClick={() => setType(item)}
            data-testid={`button-asset-type-${item.toLowerCase().replaceAll(' ', '-')}`}
          >
            {item}
          </button>
        ))}
      </div>
      {loadError && <FormAlert>{loadError}</FormAlert>}
      {loading ? (
        <PageLoader title="Gathering the listings." description="Reading every asset the house currently offers." />
      ) : filtered.length ? (
        <section className="card card-pad reveal delay-3">
          <div className="section-title">
            <h2>Listings</h2>
            <span className="label">{filtered.length} assets</span>
          </div>
          <div className="admin-row admin-row-head label">
            <span>Asset</span>
            <span>Type</span>
            <span>Status</span>
            <span>Supply</span>
            <span>Live price</span>
            <span>Actions</span>
          </div>
          {filtered.map((asset) => (
            <article className="admin-row" key={asset.id} data-testid={`row-admin-asset-${asset.id}`}>
              <div className="holding-name">
                <AssetLogo symbol={asset.symbol} logoUrl={asset.logoUrl} className={asset.accent === 'sand' ? 'sand-symbol' : ''} />
                <div>
                  <Link href={`/admin/assets/${asset.id}`} className="asset-link">
                    <strong>{asset.name}</strong>
                  </Link>
                  <span>{asset.symbol} · {asset.category}</span>
                </div>
              </div>
              <span className="muted" style={{ fontSize: 11 }}>{asset.type}</span>
              <span className={`status-pill status-${asset.status}`}>{statusLabel(asset.status)}</span>
              <span className="small-mono">{asset.aum}</span>
              <span className="small-mono">{asset.price}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-quiet" type="button" onClick={() => setActionAsset(asset)}>Mint / burn</button>
                <Link href={`/admin/assets/${asset.id}`} className="btn btn-light">Open</Link>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="card empty reveal delay-3">
          <Sparkles size={25} />
          <strong>{assets.length ? 'No assets match' : 'No assets yet'}</strong>
          <span>
            {assets.length
              ? 'Try another symbol, status, or category.'
              : 'Launch the first listing when you are ready to put it on-chain.'}
          </span>
          <button className="btn btn-light" style={{ marginTop: 16 }} type="button" onClick={() => setLaunchOpen(true)}>
            Launch an asset
          </button>
        </div>
      )}
      {note && <p className="insight" style={{ marginTop: 16 }}>{note}</p>}
      {actionAsset && (
        <MintBurnModal
          asset={actionAsset}
          myWallet={appUser?.walletAddress ?? null}
          onClose={() => setActionAsset(null)}
          onDone={(token) => {
            const next = toAdminAsset(token)
            setAssets((current) => current.map((item) => (item.id === next.id ? next : item)))
            setNote(`${token.symbol} supply is now ${formatSupply(token.totalSupply)}.`)
          }}
        />
      )}
      {launchOpen && (
        <LaunchAssetModal
          onClose={() => setLaunchOpen(false)}
          onLaunch={async (body) => {
            const { token } = await tokensAPI.launch(body)
            setAssets((current) => [toAdminAsset(token), ...current])
            setStatus('All')
            setType('All types')
            setQuery('')
          }}
        />
      )}
    </div>
  )
}
