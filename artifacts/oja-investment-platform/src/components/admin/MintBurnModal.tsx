import { useEffect, useId, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { FormAlert, formAlertFromUnknown } from '@/components/FormAlert'
import { tokensAPI, type ApiToken } from '@/lib/http_requests/tokens.api'
import type { AdminAsset } from '@/types/admin'
import { AssetLogo } from '@/components/AssetLogo'

function shortAddress(value: string) {
  if (value.length < 12) return value
  return `${value.slice(0, 6)}…${value.slice(-4)}`
}

function formatSupply(value?: string) {
  const asNumber = Number(value)
  if (!value || Number.isNaN(asNumber)) return value || '—'
  return asNumber.toLocaleString()
}

export function MintBurnModal({
  asset,
  myWallet,
  onClose,
  onDone,
}: {
  asset: AdminAsset
  myWallet: string | null
  onClose: () => void
  onDone: (token: ApiToken) => void
}) {
  const [mode, setMode] = useState<'mint' | 'burn'>('mint')
  const [wallet, setWallet] = useState(myWallet ?? '')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const titleId = useId()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const factoryAddress = asset.factoryAddress
  const validWallet = /^0x[0-9a-fA-F]{40}$/.test(wallet.trim())
  const validAmount = /^\d+(\.\d+)?$/.test(amount.trim()) && Number(amount) > 0
  const canSubmit = validWallet && validAmount && !busy

  const chips = useMemo(() => {
    const items: Array<{ id: string; label: string; value: string }> = []
    if (myWallet) items.push({ id: 'mine', label: 'My wallet', value: myWallet })
    if (mode === 'burn' && factoryAddress) {
      items.push({ id: 'factory', label: 'Factory inventory', value: factoryAddress })
    }
    return items
  }, [factoryAddress, mode, myWallet])

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    setError('')
    try {
      const result = mode === 'mint'
        ? await tokensAPI.mint(asset.id, wallet.trim(), amount.trim())
        : await tokensAPI.burn(asset.id, wallet.trim(), amount.trim())
      onDone(result.token)
      onClose()
    } catch (caught) {
      setError(formAlertFromUnknown(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="modal-wrap"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="modal-mint-burn"
      onClick={onClose}
    >
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">Supply</div>
            <h2 id={titleId}>{mode === 'mint' ? 'Mint tokens' : 'Burn tokens'}</h2>
            <p>
              {mode === 'mint'
                ? 'New tokens are created and sent to a wallet. Only admins can do this.'
                : 'Tokens are destroyed from a holder’s balance. The factory still holds leftover launch inventory.'}
            </p>
          </div>
          <button className="close-btn" type="button" onClick={onClose} aria-label="Close mint or burn" data-testid="button-close-mint-burn">
            <X size={15} />
          </button>
        </div>

        <div className="holding-name" style={{ marginBottom: 16 }}>
          <AssetLogo symbol={asset.symbol} logoUrl={asset.logoUrl} />
          <div>
            <strong>{asset.name}</strong>
            <span>Supply {formatSupply(asset.totalSupply)} {asset.symbol}</span>
          </div>
        </div>

        <div className="segmented" style={{ marginBottom: 16 }}>
          <button type="button" className={mode === 'mint' ? 'active' : ''} onClick={() => setMode('mint')} data-testid="button-mode-mint">
            Mint
          </button>
          <button type="button" className={mode === 'burn' ? 'active' : ''} onClick={() => setMode('burn')} data-testid="button-mode-burn">
            Burn
          </button>
        </div>

        <div className="field">
          <label htmlFor="supply-wallet">{mode === 'mint' ? 'Send to' : 'Burn from'}</label>
          {chips.length > 0 && (
            <div className="wallet-chips">
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className={`chip ${wallet.toLowerCase() === chip.value.toLowerCase() ? 'active' : ''}`}
                  onClick={() => setWallet(chip.value)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}
          <input
            id="supply-wallet"
            value={wallet}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="0x…"
            spellCheck={false}
            autoComplete="off"
            data-testid="input-supply-wallet"
          />
        </div>
        <p className="field-hint">
          {mode === 'mint'
            ? 'Minting always needs a recipient — tokens have to land somewhere. Regular investors cannot call this; only a signed admin request can.'
            : 'Burning always needs a source wallet. The contract destroys that wallet’s balance, not an unnamed pool of supply.'}
          {wallet && validWallet ? ` ${shortAddress(wallet)}` : ''}
        </p>

        <div className="field">
          <label htmlFor="supply-amount">Amount</label>
          <input
            id="supply-amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="1000"
            inputMode="decimal"
            data-testid="input-supply-amount"
          />
        </div>

        <FormAlert>{error}</FormAlert>

        <div className="modal-actions">
          <button className="btn btn-quiet" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => void submit()}
            disabled={!canSubmit}
            data-testid="button-confirm-supply"
          >
            {busy ? (mode === 'mint' ? 'Minting…' : 'Burning…') : mode === 'mint' ? 'Mint' : 'Burn'}
          </button>
        </div>
      </div>
    </div>
  )
}
