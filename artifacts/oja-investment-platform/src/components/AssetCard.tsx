import { AssetLogo } from '@/components/AssetLogo'
import type { Asset } from '@/types/asset'

export function AssetCard({
  asset,
  index,
  onSelect,
}: {
  asset: Asset
  index: number
  onSelect: (asset: Asset) => void
}) {
  const isComing = asset.accent === 'sand'
  return (
    <button
      className={`card asset-card reveal delay-${Math.min(index + 1, 4)} ${isComing ? 'coming-card' : ''}`}
      onClick={() => onSelect(asset)}
      data-testid={`card-asset-${asset.id}`}
    >
      <div className='asset-top'>
        <AssetLogo symbol={asset.symbol} logoUrl={asset.logoUrl} />
        <span className='tag'>{asset.category}</span>
      </div>
      <h3>{asset.name}</h3>
      <div className='description'>{asset.description}</div>
      <div className='asset-meta'>
        <div>
          <div className='label'>Current value</div>
          <div className='asset-price'>{asset.price}</div>
        </div>
        <div className='asset-return'>{asset.return}</div>
      </div>
    </button>
  )
}
