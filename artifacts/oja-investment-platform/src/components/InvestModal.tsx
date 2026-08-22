import { useState } from 'react';
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react';
import { FormAlert, formAlertFromUnknown } from '@/components/FormAlert';
import type { Asset } from '@/types/asset';
import { tokensAPI } from '@/lib/http_requests/tokens.api';

export function InvestModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const numericAmount = Number(amount || 0);
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label={`Invest in ${asset.name}`} data-testid="modal-invest">
      <div className="modal">
        {stage === 3 ? (
          <div className="success-state">
            <div className="success-check"><Check size={27} /></div>
            <h2>Investment confirmed</h2>
            <p>Your order for {asset.name} has been placed. We’ll let you know when it settles.</p>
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
                <div className="field"><label htmlFor="invest-amount">Investment amount</label><div className="amount-input"><span>{asset.type === 'Nigerian equities' || asset.type === 'Fixed income' ? '₦' : '$'}</span><input id="invest-amount" type="number" min="1" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} data-testid="input-invest-amount" /></div></div>
                <div className="review-box"><div className="review-line"><span>Available to invest</span><strong>₦246,380</strong></div><div className="review-line"><span>Estimated platform fee</span><strong>{numericAmount ? '₦' + Math.round(numericAmount * .005).toLocaleString() : '₦0'}</strong></div></div>
                <button className="btn btn-primary btn-block" disabled={!numericAmount} onClick={() => setStage(2)} style={{ opacity: numericAmount ? 1 : .52 }} data-testid="button-review-investment">Review investment <ChevronRight size={15} /></button>
              </>
            ) : (
              <>
                <div className="review-box"><div className="review-line"><span>Asset</span><strong>{asset.symbol}</strong></div><div className="review-line"><span>Amount</span><strong>{asset.type === 'Nigerian equities' || asset.type === 'Fixed income' ? '₦' : '$'}{numericAmount.toLocaleString()}</strong></div><div className="review-line"><span>Portfolio after order</span><strong>Balanced</strong></div></div>
                {error && <FormAlert>{error}</FormAlert>}
                <div className="modal-actions"><button className="btn btn-quiet" onClick={() => setStage(1)} data-testid="button-edit-investment"><ArrowLeft size={14} /> Edit</button><button className="btn btn-primary" disabled={busy} onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await tokensAPI.swap(asset.id, amount);
                    setStage(3);
                  } catch (err) {
                    setError(formAlertFromUnknown(err));
                  } finally {
                    setBusy(false);
                  }
                }} data-testid="button-confirm-investment">{busy ? 'Swapping…' : 'Confirm investment'}</button></div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
