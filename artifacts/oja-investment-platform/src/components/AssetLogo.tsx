import { useState } from 'react'

export function AssetLogo({
  symbol,
  logoUrl,
  className,
}: {
  symbol: string
  logoUrl?: string | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(logoUrl) && !failed

  return (
    <span className={`asset-symbol ${className ?? ''}`.trim()}>
      {showImage ? (
        <img
          src={logoUrl!}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        symbol.slice(0, 2)
      )}
    </span>
  )
}
