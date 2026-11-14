import { useState } from 'react'
import { Field, MoneyInput, Segmented, Sheet, Btn } from '../ui'
import type { PriceEdit } from '../types'
import { rupees } from '../format'

const REASONS = ['Bargain', 'Mistake', 'Other'] as const

// Lower an amount (udhar balance, pre-order price) with a reason. `lowest` is the smallest allowed new amount.
export function PriceEditSheet({ title, current, lowest = 0, onClose, onSave }: { title: string; current: number; lowest?: number; onClose: () => void; onSave: (n: number, reason: string) => void }) {
  const [amt, setAmt] = useState('')
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Bargain')
  const [note, setNote] = useState('')
  const n = Number(amt)
  const error = amt === '' ? '' : n >= current ? 'Must be less than the current amount' : n < lowest ? `Can't be less than ${rupees(lowest)} (already paid)` : ''
  const ok = amt !== '' && !error && (reason !== 'Other' || note.trim())
  return (
    <Sheet onClose={onClose} title={title} footer={<Btn variant="primary" block disabled={!ok} onClick={() => onSave(n, reason === 'Other' ? `Other: ${note.trim()}` : reason)}>Save new amount</Btn>}>
      <div className="space-y-4">
        <div className="py-2 text-center text-2xl font-semibold num">
          <span className="text-muted line-through">{rupees(current)}</span> <span className="text-muted">→</span> {amt ? rupees(n) : '₹ ?'}
        </div>
        <Field label="New amount" error={error}><MoneyInput value={amt} onChange={setAmt} autoFocus /></Field>
        <Field label="Reason"><Segmented value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} /></Field>
        {reason === 'Other' && <Field label="Write the reason"><input className="inp" value={note} onChange={(e) => setNote(e.target.value)} /></Field>}
        <p className="text-[13px] text-muted">Saved with your name and the time. The owner sees it in the activity log.</p>
      </div>
    </Sheet>
  )
}

// "₹5,000 → ₹4,900 · Bargain" for the most recent edit.
export const lastEdit = (edits: PriceEdit[]) => edits[0] && `${rupees(edits[0].old)} → ${rupees(edits[0].new)} · ${edits[0].reason}`
