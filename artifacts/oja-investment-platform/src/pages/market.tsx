import { AssetCard } from '@/components/AssetCard'
import { AssetDetail } from '@/components/AssetDetail'
import { FormAlert } from '@/components/FormAlert'
import { InvestModal } from '@/components/InvestModal'
import { PageHeading } from '@/components/PageHeading'
import { PageLoader } from '@/components/PageLoader'
import { getOjaErrorMessage } from '@/lib/http_requests'
import { tokensAPI, type ApiToken } from '@/lib/http_requests/tokens.api'
import { livePriceLabel } from '@/lib/money'
import type { Asset } from '@/types/asset'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

const typeLabel: Record<ApiToken['assetType'], Asset['type']> = {
  nigerian_equities: 'Nigerian equities',
  us_equities: 'US equities',
  fixed_income: 'Fixed income',
  real_world_assets: 'Real-world assets',
}

function toAsset(token: ApiToken): Asset {
  return {
    id: token.id,
    symbol: token.symbol,
    name: token.name,
    category: token.category ?? '',
    type: typeLabel[token.assetType],
    price: livePriceLabel(token.currency, token.priceNgn, token.priceUsd, token.fxUsdNgn),
    return: '',
    description: token.description ?? '',
    risk: 'Moderate',
    logoUrl: token.logoUrl ?? undefined,
    tokenAddress: token.tokenAddress ?? undefined,
    currency: token.currency,
  }
}

export default function Market() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<Asset | null>(null)
  const [investAsset, setInvestAsset] = useState<Asset | null>(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const filters = [
    'All',
    'Nigerian equities',
    'US equities',
    'Fixed income',
    'Real-world assets',
  ]
  const filteredAssets = useMemo(
    () =>
      assets.filter(
        (asset) =>
          (filter === 'All' || asset.type === filter) &&
          `${asset.name} ${asset.symbol} ${asset.category}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [assets, filter, query],
  )

  useEffect(() => {
    setLoading(true)
    tokensAPI
      .list()
      .then((rows) => {
        setAssets(rows.map(toAsset))
        setLoadError('')
      })
      .catch((error) => setLoadError(getOjaErrorMessage(error)))
      .finally(() => setLoading(false))
  }, [])
  return (
    <div className='page'>
      <PageHeading
        eyebrow='The market'
        title={
          <>
            Find your <em>next hold.</em>
          </>
        }
        description='Curated assets for a life lived across places, plans, and time.'
      />
      {loadError && <FormAlert>{loadError}</FormAlert>}
      <div className='market-controls reveal delay-1'>
        <div className='search-box'>
          <Search size={16} />
          <input
            type='search'
            placeholder='Search assets, sectors, or symbols'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid='input-market-search'
          />
        </div>
        <div className='filter-row'>
          {filters.map((item) => (
            <button
              key={item}
              className={`filter-btn ${filter === item ? 'active' : ''}`}
              onClick={() => setFilter(item)}
              data-testid={`button-filter-${item.toLowerCase().replaceAll(' ', '-')}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <PageLoader
          title='Opening the market.'
          description='Fetching live listings and pool marks.'
        />
      ) : filteredAssets.length ? (
        <div className='market-grid'>
          {filteredAssets.map((asset, index) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              index={index}
              onSelect={setSelected}
            />
          ))}
        </div>
      ) : (
        <div className='card empty'>
          <Search size={25} />
          <strong>No assets found</strong>
          <span>Try a different symbol, sector, or category.</span>
        </div>
      )}
      {selected && (
        <AssetDetail
          asset={selected}
          onClose={() => setSelected(null)}
          onInvest={() => {
            setSelected(null)
            setInvestAsset(selected)
          }}
        />
      )}
      {investAsset && (
        <InvestModal asset={investAsset} onClose={() => setInvestAsset(null)} />
      )}
    </div>
  )
}
