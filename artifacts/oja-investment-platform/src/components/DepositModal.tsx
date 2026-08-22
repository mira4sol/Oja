import { useState } from 'react';
import { Check, ChevronRight, X } from 'lucide-react';

export function DepositModal({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [method, setMethod] = useState('Bank transfer');
  const [amount, setAmount] = useState('');
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label="Fund Oja wallet" data-testid="modal-deposit">
      <div className="modal">
        {stage === 3 ? (
          <div className="success-state"><div className="success-check"><Check size={27} /></div><h2>Funding request created</h2><p>Your {method.toLowerCase()} details are ready. We’ll update your wallet when the funds arrive.</p><button className="btn btn-primary btn-block" style={{ marginTop: 22 }} onClick={onClose} data-testid="button-close-deposit-success">Done</button></div>
        ) : (
          <>
            <div className="modal-head"><div><div className="eyebrow">Add to your wallet</div><h2>{stage === 1 ? 'Fund Oja' : 'Confirm deposit'}</h2><p>{stage === 1 ? 'Choose a familiar way to move money into your investment account.' : 'Review the funding method and amount.'}</p></div><button className="close-btn" onClick={onClose} aria-label="Close deposit modal" data-testid="button-close-deposit"><X size={15} /></button></div>
            {stage === 1 ? <><div className="field"><label>Funding method</label><div className="filter-row"><button className={`filter-btn ${method === 'Bank transfer' ? 'active' : ''}`} onClick={() => setMethod('Bank transfer')} data-testid="button-method-bank">Bank transfer</button><button className={`filter-btn ${method === 'Debit card' ? 'active' : ''}`} onClick={() => setMethod('Debit card')} data-testid="button-method-card">Debit card</button></div></div><div className="field"><label htmlFor="deposit-amount">Amount</label><div className="amount-input"><span>₦</span><input id="deposit-amount" type="number" min="1" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} data-testid="input-deposit-amount" /></div></div><button className="btn btn-primary btn-block" disabled={!Number(amount)} onClick={() => setStage(2)} style={{ opacity: Number(amount) ? 1 : .52 }} data-testid="button-review-deposit">Review deposit <ChevronRight size={15} /></button></> : <><div className="review-box"><div className="review-line"><span>Funding method</span><strong>{method}</strong></div><div className="review-line"><span>Amount</span><strong>₦{Number(amount).toLocaleString()}</strong></div><div className="review-line"><span>Expected arrival</span><strong>{method === 'Bank transfer' ? 'Within 10 minutes' : 'Instant'}</strong></div></div><div className="modal-actions"><button className="btn btn-quiet" onClick={() => setStage(1)} data-testid="button-edit-deposit">Edit</button><button className="btn btn-primary" onClick={() => setStage(3)} data-testid="button-confirm-deposit">Confirm deposit</button></div></>}
          </>
        )}
      </div>
    </div>
  );
}
