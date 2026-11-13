import { useState } from 'react'
import { udharBalance, useStore } from '../store'
import type { Udhar } from '../types'
import { Btn, Card, Chip, Empty, Field, Label, Money, MoneyInput, Pill, Row, Segmented, Sheet } from '../ui'
import { MessageSheet } from './messages'
import { dateShort, rupees, time } from '../format'

type UdharSheet = 'pay' | 'edit' | 'remind' | 'history'

export function UdharCard({ u }: { u: Udhar }) {
  const { d, set, session, toast, log } = useStore()
  const c = d.customers.find((x) => x.id === u.customerId)!
  const bal = udharBalance(u)
  const paid = u.amount - bal
  const [sheet, setSheet] = useState<UdharSheet | null>(null)
  const update = (fn: (y: Udhar) => Udhar) => set((x) => ({ ...x, udhar: x.udhar.map((y) => (y.id === u.id ? fn(y) : y)) }))
  const takePayment = (amt: number) => {
    update((y) => ({ ...y, payments: [...y.payments, { amt, ts: new Date().toISOString(), by: session!.name }] }))
    setSheet(null)
    toast(amt >= bal ? `${c.name} cleared · udhar closed` : `Got ${rupees(amt)} · ${rupees(bal - amt)} left`, () => update((y) => ({ ...y, payments: y.payments.slice(0, -1) })))
  }
  const editAmount = (next: number, reason: string) => {
    update((y) => ({ ...y, amount: next + paid, edits: [{ old: bal, new: next, reason, by: session!.name, ts: new Date().toISOString() }, ...y.edits] }))
    log(`Edited udhar · ${c.name} ${rupees(bal)} → ${rupees(next)} · ${reason}`, 'udhar')
    setSheet(null)
    toast(`Udhar changed ${rupees(bal)} → ${rupees(next)}`)
  }
  return (
    <Card className="p-4">
      <button className="flex w-full items-start gap-3 text-left" onClick={() => setSheet('history')}>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{c.name}</div>
          <Label>{u.note} · since {dateShort(u.createdAt)} · {u.by}</Label>
          {u.edits.length > 0 && <Label>Edited {rupees(u.edits[0].old)} → {rupees(u.edits[0].new)} · {u.edits[0].reason}</Label>}
        </div>
        <div className="text-right">
          <div className="text-xl font-semibold text-bad"><Money v={bal} /></div>
          {paid > 0 && <div className="text-xs text-muted">paid <Money v={paid} /></div>}
        </div>
      </button>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Btn size="sm" variant="primary" onClick={() => setSheet('pay')}>Take payment</Btn>
        <Btn size="sm" variant="soft" onClick={() => setSheet('remind')}>Remind</Btn>
        <Btn size="sm" onClick={() => setSheet('edit')}>Edit amount</Btn>
      </div>
      {sheet === 'pay' && <PaySheet bal={bal} onClose={() => setSheet(null)} onSave={takePayment} />}
      {sheet === 'edit' && <EditSheet bal={bal} onClose={() => setSheet(null)} onSave={editAmount} />}
      {sheet === 'remind' && <MessageSheet title="Udhar reminder" onClose={() => setSheet(null)} phone={c.phone} templateId="t2" values={{ name: c.name.split(' ')[0], balance: String(bal) }} />}
      {sheet === 'history' && (
        <Sheet onClose={() => setSheet(null)} title={`Udhar · ${c.name}`}>
          <div className="py-2 text-center"><Label>Balance</Label><div className="text-[34px] font-semibold text-bad"><Money v={bal} /></div></div>
          <Card>
            <Row title={`Udhar given · ${u.note}`} sub={`${dateShort(u.createdAt)} · ${u.by}`} right={<Money v={u.original} className="font-semibold" />} />
            {[...u.edits].reverse().map((e, i) => (
              <Row key={i} title={<span className="num">{rupees(e.old)} → {rupees(e.new)}</span>} sub={`${e.reason} · ${e.by} · ${dateShort(e.ts)} ${time(e.ts)}`} right={<Pill tone="warn">−{rupees(e.old - e.new)}</Pill>} />
            ))}
            {u.payments.map((p, i) => (
              <Row key={i} title="Payment received" sub={`${dateShort(p.ts)} ${time(p.ts)} · ${p.by}`} right={<Money v={p.amt} className="font-semibold text-ok" />} />
            ))}
          </Card>
          <p className="mt-3 text-[13px] text-muted">An edit counts as a discount. The entry leaves the list at ₹0 and stays in history.</p>
        </Sheet>
      )}
    </Card>
  )
}

function PaySheet({ onClose, bal, onSave }: { onClose: () => void; bal: number; onSave: (amt: number) => void }) {
  const [amt, setAmt] = useState('')
  const [pay, setPay] = useState<'cash' | 'upi'>('cash')
  const n = Number(amt)
  return (
    <Sheet onClose={onClose} title="Take payment" footer={<Btn variant="primary" block disabled={!n || n > bal} onClick={() => onSave(n)}>Save payment</Btn>}>
      <div className="space-y-4">
        <div className="text-center text-muted">Balance <b className="text-ink num">{rupees(bal)}</b></div>
        <Field label="Amount received" error={n > bal && 'More than the balance'}><MoneyInput value={amt} onChange={setAmt} autoFocus /></Field>
        <Chip onClick={() => setAmt(String(bal))}>Full {rupees(bal)}</Chip>
        <Segmented value={pay} onChange={setPay} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }]} />
      </div>
    </Sheet>
  )
}

const REASONS = ['Bargain', 'Mistake', 'Other'] as const

function EditSheet({ onClose, bal, onSave }: { onClose: () => void; bal: number; onSave: (n: number, reason: string) => void }) {
  const [amt, setAmt] = useState('')
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Bargain')
  const [note, setNote] = useState('')
  const n = Number(amt)
  const ok = amt !== '' && n < bal && (reason !== 'Other' || note.trim())
  return (
    <Sheet onClose={onClose} title="Edit udhar amount" footer={<Btn variant="primary" block disabled={!ok} onClick={() => onSave(n, reason === 'Other' ? `Other: ${note.trim()}` : reason)}>Save new amount</Btn>}>
      <div className="space-y-4">
        <div className="py-2 text-center text-2xl font-semibold num">
          <span className="text-muted line-through">{rupees(bal)}</span> <span className="text-muted">→</span> {amt ? rupees(n) : '₹ ?'}
        </div>
        <Field label="New amount" error={amt !== '' && n >= bal && 'Must be less than the current balance'}><MoneyInput value={amt} onChange={setAmt} autoFocus placeholder={String(bal - 100)} /></Field>
        <Field label="Reason"><Segmented value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} /></Field>
        {reason === 'Other' && <Field label="Write the reason"><input className="inp" value={note} onChange={(e) => setNote(e.target.value)} /></Field>}
        <p className="text-[13px] text-muted">Saved with your name and the time. The owner sees it.</p>
      </div>
    </Sheet>
  )
}

export function UdharList() {
  const { d } = useStore()
  const open = d.udhar.filter((u) => udharBalance(u) > 0)
  const total = open.reduce((a, u) => a + udharBalance(u), 0)
  return (
    <div>
      <Card className="mb-3 flex items-center justify-between p-4">
        <div><Label>Total udhar · {open.length} people</Label><div className="text-[28px] font-semibold text-bad"><Money v={total} /></div></div>
      </Card>
      <div className="space-y-3">{open.map((u) => <UdharCard key={u.id} u={u} />)}</div>
      {!open.length && <Empty text="No udhar. Everyone has paid." />}
    </div>
  )
}
