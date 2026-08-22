import { useEffect, useId, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react'
import type { Asset } from '@/types/asset'
import { FormAlert } from '@/components/FormAlert'
import { applyApiFormError } from '@/lib/http_requests'
import type { LaunchTokenBody } from '@/lib/http_requests/tokens.api'

const assetTypes: Asset['type'][] = [
  'Nigerian equities',
  'US equities',
  'Fixed income',
  'Real-world assets',
]

const risks = ['Lower', 'Moderate', 'Higher'] as const

type FormState = {
  name: string
  symbol: string
  type: Asset['type']
  category: string
  amount: string
  imageUrl: string
  price: string
  risk: (typeof risks)[number]
  description: string
}

const emptyForm: FormState = {
  name: '',
  symbol: '',
  type: 'Nigerian equities',
  category: '',
  amount: '',
  imageUrl: '',
  price: '',
  risk: 'Moderate',
  description: '',
}

type FieldErrors = Partial<Record<keyof FormState, string>>

const launchFieldIds: Record<string, string> = {
  name: 'launch-name',
  symbol: 'launch-symbol',
  category: 'launch-category',
  amount: 'launch-amount',
  imageUrl: 'launch-image',
  price: 'launch-price',
  description: 'launch-description',
}

function focusLaunchField(key: string) {
  document.getElementById(launchFieldIds[key] ?? `launch-${key}`)?.focus()
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function usesNaira(type: Asset['type']) {
  return type !== 'US equities'
}

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {}
  if (!form.name.trim()) errors.name = 'Give the asset a name people will recognize.'
  if (!form.symbol.trim()) errors.symbol = 'Add a short symbol, like SEPLAT.'
  if (!form.category.trim()) errors.category = 'Name the sector or category.'
  if (!form.amount.trim() || Number(form.amount) <= 0) errors.amount = 'Add the token supply to mint on-chain.'
  if (!form.imageUrl.trim()) errors.imageUrl = 'Paste an image URL for the asset.'
  else if (!isHttpUrl(form.imageUrl.trim())) errors.imageUrl = 'Use a full image URL, starting with https://.'
  if (!form.price.trim() || Number(form.price) <= 0) {
    errors.price = usesNaira(form.type)
      ? 'Set the NGN price the keeper should target.'
      : 'Set the USD price the keeper should target.'
  }
  if (!form.description.trim()) errors.description = 'Write one sentence about what this is.'
  return errors
}

export function LaunchAssetModal({
  onClose,
  onLaunch,
}: {
  onClose: () => void
  onLaunch: (body: LaunchTokenBody) => Promise<void>
}) {
  const [stage, setStage] = useState<1 | 2 | 3>(1)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [busy, setBusy] = useState(false)
  const [launchError, setLaunchError] = useState('')
  const titleId = useId()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    if (launchError) setLaunchError('')
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current }
        delete next[key]
        return next
      })
    }
  }

  function handleReview(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      const first = Object.keys(nextErrors)[0]
      focusLaunchField(first)
      return
    }
    setStage(2)
  }

  async function handleConfirm() {
    setBusy(true)
    setLaunchError('')
    try {
      await onLaunch({
        name: form.name.trim(),
        symbol: form.symbol.trim().toUpperCase(),
        type: form.type,
        category: form.category.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        amount: form.amount.trim(),
        price: form.price.trim(),
        risk: form.risk,
        currency: form.type === 'US equities' ? 'usd' : 'ngn',
      })
      setStage(3)
    } catch (error) {
      const { message, fields } = applyApiFormError(error, 'Could not launch this listing.')
      if (Object.keys(fields).length) {
        setErrors((current) => ({ ...current, ...fields }))
        setStage(1)
        const first = Object.keys(fields)[0]
        window.requestAnimationFrame(() => focusLaunchField(first))
      }
      setLaunchError(message)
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
      data-testid="modal-launch-asset"
      onClick={onClose}
    >
      <div className="modal modal-wide" onClick={(event) => event.stopPropagation()}>
        {stage === 3 ? (
          <div className="success-state">
            <div className="success-check"><Check size={27} /></div>
            <h2 id={titleId}>Asset is live on-chain</h2>
            <p>{form.name} is now on the house list. Investors will see it in the market.</p>
            <button className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={onClose} data-testid="button-close-launch-success">
              Back to assets
            </button>
          </div>
        ) : (
          <>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{stage === 1 ? 'New listing' : 'One last look'}</div>
                <h2 id={titleId}>{stage === 1 ? 'Launch an asset' : 'Ready to publish?'}</h2>
                <p>
                  {stage === 1
                    ? 'Describe it the way you would keep it yourself.'
                    : 'Make sure the name, symbol, and terms feel right.'}
                </p>
              </div>
              <button className="close-btn" onClick={onClose} aria-label="Close launch modal" data-testid="button-close-launch">
                <X size={15} />
              </button>
            </div>
            {stage === 1 ? (
              <form onSubmit={handleReview}>
                <FormAlert>{launchError}</FormAlert>
                <div className="field">
                  <label htmlFor="launch-name">Asset name</label>
                  <input
                    id="launch-name"
                    name="name"
                    value={form.name}
                    onChange={(event) => setField('name', event.target.value)}
                    placeholder="Seplat Energy"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'launch-name-error' : undefined}
                    data-testid="input-launch-name"
                  />
                  {errors.name && <span id="launch-name-error" className="field-error">{errors.name}</span>}
                </div>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="launch-symbol">Symbol</label>
                    <input
                      id="launch-symbol"
                      name="symbol"
                      value={form.symbol}
                      onChange={(event) => setField('symbol', event.target.value)}
                      placeholder="SEPLAT"
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={Boolean(errors.symbol)}
                      aria-describedby={errors.symbol ? 'launch-symbol-error' : undefined}
                      data-testid="input-launch-symbol"
                    />
                    {errors.symbol && <span id="launch-symbol-error" className="field-error">{errors.symbol}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="launch-category">Category</label>
                    <input
                      id="launch-category"
                      name="category"
                      value={form.category}
                      onChange={(event) => setField('category', event.target.value)}
                      placeholder="Energy"
                      autoComplete="off"
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? 'launch-category-error' : undefined}
                      data-testid="input-launch-category"
                    />
                    {errors.category && <span id="launch-category-error" className="field-error">{errors.category}</span>}
                  </div>
                </div>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="launch-type">Type</label>
                    <select
                      id="launch-type"
                      name="type"
                      value={form.type}
                      onChange={(event) => setField('type', event.target.value as Asset['type'])}
                      data-testid="select-launch-type"
                    >
                      {assetTypes.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="launch-risk">Risk</label>
                    <select
                      id="launch-risk"
                      name="risk"
                      value={form.risk}
                      onChange={(event) => setField('risk', event.target.value as FormState['risk'])}
                      data-testid="select-launch-risk"
                    >
                      {risks.map((risk) => (
                        <option key={risk} value={risk}>{risk}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="launch-amount">Supply to mint</label>
                    <input
                      id="launch-amount"
                      name="amount"
                      value={form.amount}
                      onChange={(event) => setField('amount', event.target.value)}
                      placeholder="1000000"
                      autoComplete="off"
                      inputMode="decimal"
                      aria-invalid={Boolean(errors.amount)}
                      aria-describedby={errors.amount ? 'launch-amount-error' : undefined}
                      data-testid="input-launch-amount"
                    />
                    {errors.amount && <span id="launch-amount-error" className="field-error">{errors.amount}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="launch-image">Image URL</label>
                    <input
                      id="launch-image"
                      name="imageUrl"
                      value={form.imageUrl}
                      onChange={(event) => setField('imageUrl', event.target.value)}
                      placeholder="https://…"
                      autoComplete="off"
                      aria-invalid={Boolean(errors.imageUrl)}
                      aria-describedby={errors.imageUrl ? 'launch-image-error' : undefined}
                      data-testid="input-launch-image"
                    />
                    {errors.imageUrl && <span id="launch-image-error" className="field-error">{errors.imageUrl}</span>}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="launch-price">{usesNaira(form.type) ? 'Target price (NGN)' : 'Target price (USD)'}</label>
                  <div className="amount-input">
                    <span>{usesNaira(form.type) ? '₦' : '$'}</span>
                    <input
                      id="launch-price"
                      name="price"
                      value={form.price}
                      onChange={(event) => setField('price', event.target.value)}
                      placeholder={usesNaira(form.type) ? '2450' : '1.50'}
                      autoComplete="off"
                      inputMode="decimal"
                      aria-invalid={Boolean(errors.price)}
                      aria-describedby={errors.price ? 'launch-price-error' : 'launch-price-hint'}
                      data-testid="input-launch-price"
                    />
                  </div>
                  {errors.price
                    ? <span id="launch-price-error" className="field-error">{errors.price}</span>
                    : <span id="launch-price-hint" className="field-hint">Investors see the live pool. This target is only for you and the keeper.</span>}
                </div>
                <div className="field">
                  <label htmlFor="launch-description">Description</label>
                  <textarea
                    id="launch-description"
                    name="description"
                    value={form.description}
                    onChange={(event) => setField('description', event.target.value)}
                    placeholder="A leading independent energy producer in Nigeria."
                    rows={3}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? 'launch-description-error' : undefined}
                    data-testid="input-launch-description"
                  />
                  {errors.description && <span id="launch-description-error" className="field-error">{errors.description}</span>}
                </div>
                <button className="btn btn-primary btn-block" type="submit" data-testid="button-review-launch">
                  Review listing <ChevronRight size={15} />
                </button>
              </form>
            ) : (
              <>
                <div className="review-box">
                  <div className="review-line"><span>Name</span><strong>{form.name}</strong></div>
                  <div className="review-line"><span>Symbol</span><strong>{form.symbol.toUpperCase()}</strong></div>
                  <div className="review-line"><span>Type</span><strong>{form.type}</strong></div>
                  <div className="review-line"><span>Category</span><strong>{form.category}</strong></div>
                  <div className="review-line"><span>Supply</span><strong>{form.amount}</strong></div>
                  <div className="review-line"><span>Target price</span><strong>{usesNaira(form.type) ? '₦' : '$'}{form.price}</strong></div>
                  <div className={`review-line ${errors.imageUrl ? 'is-invalid' : ''}`}><span>Image</span><strong style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>{form.imageUrl}</strong></div>
                  <div className="review-line"><span>Risk</span><strong>{form.risk}</strong></div>
                  <div className="review-line"><span>Status</span><strong>Live on-chain, then saved</strong></div>
                </div>
                <p className="muted" style={{ fontSize: 12, margin: '0 0 17px', lineHeight: 1.5 }}>{form.description}</p>
                <FormAlert>{launchError}</FormAlert>
                <div className="modal-actions">
                  <button className="btn btn-quiet" type="button" onClick={() => setStage(1)} data-testid="button-edit-launch">
                    <ArrowLeft size={14} /> Edit
                  </button>
                  <button className="btn btn-primary" type="button" onClick={() => void handleConfirm()} disabled={busy} data-testid="button-confirm-launch">
                    {busy ? 'Launching on-chain…' : 'Launch on-chain'}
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
