import { useState } from 'react'
import { MessageCircle, Phone, Plus, X } from 'lucide-react'
import { useStore } from '../store'
import type { Item, Pay, Preorder, Sale } from '../types'
import { Btn, Card, Empty, Field, IconBtn, Label, LinkBtn, Money, MoneyInput, Pill, Segmented, Sheet, cx } from '../ui'
import { CustomerPicker } from './customers'
import { MessageSheet } from './messages'
import { PriceEditSheet, lastEdit } from './priceEdit'
import { dateShort, rupees } from '../format'

const STAGES: { id: Preorder['status']; label: string }[] = [{ id: 'advance', label: 'Advance' }, { id: 'bought', label: 'Bought' }, { id: 'delivered', label: 'Delivered' }]

export function NewPreorderSheet({ onClose, item }: { onClose: () => void; item?: Item }) {
  const { set, session, toast } = useStore()
  const [cust, setCust] = useState<string | null>(null)
  const [what, setWhat] = useState(item?.name ?? '')
  const [model, setModel] = useState(item?.fits[0] ?? '')
  const [total, setTotal] = useState(item ? String(item.price) : '')
  const [adv, setAdv] = useState('')
  const [tried, setTried] = useState(false)
  const save = () => {
    setTried(true)
    if (!cust || !what.trim() || !Number(total)) return
    const now = Date.now()
    set((x) => ({ ...x, preorders: [{ id: `p${now}`, customerId: cust, item: what.trim(), model: model.trim() || 'Any', total: Number(total), advance: Number(adv), status: 'advance', createdAt: new Date(now).toISOString(), due: new Date(now + 3 * 864e5).toISOString(), by: session!.name, edits: [] }, ...x.preorders] }))
    toast(`Pre-order saved · advance ${rupees(Number(adv))}`)
    onClose()
  }
  return (
    <Sheet onClose={onClose} title="New pre-order" footer={<Btn variant="primary" block onClick={save}>Save pre-order</Btn>}>
      <div className="space-y-4">
        <Field label="Customer (required)" error={tried && !cust && 'Pick or add a customer'}><CustomerPicker value={cust} onChange={setCust} required /></Field>
        <Field label="Item" error={tried && !what.trim() && 'What does the customer want?'}><input className="inp" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="e.g. Folder – Original" /></Field>
        <Field label="Phone model"><input className="inp" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Samsung A55" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total price" error={tried && !Number(total) && 'Enter price'}><MoneyInput value={total} onChange={setTotal} /></Field>
          <Field label="Advance taken"><MoneyInput value={adv} onChange={setAdv} placeholder="0" /></Field>
        </div>
      </div>
    </Sheet>
  )
}

function PreorderCard({ p }: { p: Preorder }) {
  const { d, set, session, toast, log } = useStore()
  const c = d.customers.find((x) => x.id === p.customerId)!
  const [sheet, setSheet] = useState<'bought' | 'tell' | 'deliver' | 'bargain' | null>(null)
  const idx = STAGES.findIndex((s) => s.id === p.status)
  const bal = p.total - p.advance
  // Removes it from the list only; a delivered pre-order's sale stays in the reports.
  const remove = () => {
    const prev = d.preorders
    set((x) => ({ ...x, preorders: x.preorders.filter((y) => y.id !== p.id) }))
    toast(`Pre-order deleted · ${p.item}`, () => set((x) => ({ ...x, preorders: prev })))
  }
  const update = (patch: Partial<Preorder>) => set((x) => ({ ...x, preorders: x.preorders.map((y) => (y.id === p.id ? { ...y, ...patch } : y)) }))
  const priceEdit = (total: number, reason: string) => ({ total, edits: [{ old: p.total, new: total, reason, by: session!.name, ts: new Date().toISOString() }, ...p.edits] })
  const bargain = (total: number, reason: string) => {
    update(priceEdit(total, reason))
    log(`Pre-order price · ${c.name} ${rupees(p.total)} → ${rupees(total)} · ${reason}`, 'edit')
    toast(`Price changed ${rupees(p.total)} → ${rupees(total)}`)
    setSheet(null)
  }
  const markBought = (cost: number) => {
    update({ status: 'bought', cost })
    toast('Marked bought · tell the customer', () => update({ status: p.status, cost: p.cost }))
    setSheet(null)
  }
  // Delivery records the pre-order as a sale for its final price; the advance was already counted as cash in.
  const deliver = (final: number, pay: Pay) => {
    const ts = new Date().toISOString()
    const sale: Sale = { id: `s${Date.now()}`, ts, worker: session!.name, customerId: p.customerId, pay, advance: p.advance,
      lines: [{ kind: 'preorder', name: `${p.item} (${p.model})`, qty: 1, price: final, cost: p.cost ?? 0, min: 0 }] }
    const prev = { preorders: d.preorders, sales: d.sales, udhar: d.udhar }
    const patch = { status: 'delivered' as const, ...(final < p.total ? priceEdit(final, 'Bargain at delivery') : {}) }
    const owed = final - p.advance
    const udhar = pay === 'udhar' && owed > 0 ? [{ id: `u${Date.now()}`, customerId: p.customerId, amount: owed, original: owed, createdAt: ts, by: session!.name, note: `Pre-order · ${p.item}`, payments: [], edits: [] }, ...d.udhar] : d.udhar
    set((x) => ({ ...x, preorders: x.preorders.map((y) => (y.id === p.id ? { ...y, ...patch } : y)), sales: [...x.sales, sale], udhar }))
    if (final < p.total) log(`Pre-order price · ${c.name} ${rupees(p.total)} → ${rupees(final)} · Bargain at delivery`, 'edit')
    toast(`Delivered · collected ${rupees(final - p.advance)}`, () => set((x) => ({ ...x, ...prev })))
    setSheet(null)
  }
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{p.item}</div>
          <Label>{p.model} · {c.name} · due {dateShort(p.due)}</Label>
          {p.edits.length > 0 && <Label>Price {lastEdit(p.edits)}</Label>}
        </div>
        <Pill tone={p.status === 'delivered' ? 'ok' : p.status === 'bought' ? 'accent' : 'warn'}>{STAGES[idx].label}</Pill>
        <div className="-mr-3 -mt-3"><IconBtn label={`Delete pre-order ${p.item}`} onClick={remove}><X size={18} /></IconBtn></div>
      </div>
      <div className="mt-3 flex gap-1">{STAGES.map((s, i) => <span key={s.id} className={cx('h-1.5 flex-1 rounded-full', i <= idx ? 'bg-accent' : 'bg-line')} />)}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div><Label>Total</Label><Money v={p.total} className="font-semibold" /></div>
        <div><Label>Advance</Label><Money v={p.advance} className="font-semibold" /></div>
        <div><Label>Balance</Label><Money v={bal} className={cx('font-semibold', bal > 0 && 'text-warn')} /></div>
      </div>
      {p.status !== 'delivered' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {p.status === 'bought' && (
            <>
              <Btn variant="soft" onClick={() => setSheet('tell')}><MessageCircle size={18} />Tell customer</Btn>
              <LinkBtn href={`tel:+91${c.phone}`}><Phone size={18} />Call</LinkBtn>
            </>
          )}
          <Btn onClick={() => setSheet('bargain')}>Bargain</Btn>
          {p.status === 'advance' && <Btn variant="primary" onClick={() => setSheet('bought')}>Mark bought</Btn>}
          {p.status === 'bought' && <Btn variant="primary" onClick={() => setSheet('deliver')}>Delivered · {rupees(bal)}</Btn>}
        </div>
      )}
      {sheet === 'bought' && <BoughtSheet onClose={() => setSheet(null)} onSave={markBought} />}
      {sheet === 'tell' && <MessageSheet title="Tell customer" onClose={() => setSheet(null)} phone={c.phone} templateId="t1" values={{ name: c.name.split(' ')[0], item: `${p.item} (${p.model})`, balance: String(bal) }} />}
      {sheet === 'bargain' && <PriceEditSheet title="Bargain pre-order price" current={p.total} lowest={p.advance} onClose={() => setSheet(null)} onSave={bargain} />}
      {sheet === 'deliver' && <DeliverSheet p={p} onClose={() => setSheet(null)} onSave={deliver} />}
    </Card>
  )
}

function BoughtSheet({ onClose, onSave }: { onClose: () => void; onSave: (cost: number) => void }) {
  const [cost, setCost] = useState('')
  return (
    <Sheet onClose={onClose} title="Mark bought" footer={<Btn variant="primary" block disabled={cost === ''} onClick={() => onSave(Number(cost))}>Save · bought</Btn>}>
      <Field label="Cost price (what the shop paid)"><MoneyInput value={cost} onChange={setCost} autoFocus /></Field>
      <p className="mt-2 text-[13px] text-muted">Used to work out the profit when the pre-order is delivered.</p>
    </Sheet>
  )
}

// The customer can still bargain at the counter: the final price may be lowered, but not below the advance.
function DeliverSheet({ p, onClose, onSave }: { p: Preorder; onClose: () => void; onSave: (final: number, pay: Pay) => void }) {
  const [final, setFinal] = useState(String(p.total))
  const [pay, setPay] = useState<Pay>('cash')
  const n = Number(final)
  const error = n > p.total ? `More than the price ${rupees(p.total)}` : n < p.advance ? `Can't be less than the advance ${rupees(p.advance)}` : ''
  return (
    <Sheet onClose={onClose} title="Deliver and collect balance" footer={<Btn variant="primary" block disabled={!!error || final === ''} onClick={() => onSave(n, pay)}>Delivered · collect {rupees(Math.max(0, n - p.advance))}</Btn>}>
      <div className="space-y-4">
        <Field label="Final price" hint={n < p.total ? `bargain −${rupees(p.total - n)}` : undefined} error={error}><MoneyInput value={final} onChange={setFinal} /></Field>
        <div className="grid grid-cols-2 gap-2 text-center">
          <Card className="p-3"><Label>Advance paid</Label><Money v={p.advance} className="font-semibold" /></Card>
          <Card className="p-3"><Label>Collect now</Label><Money v={Math.max(0, n - p.advance)} className="text-xl font-semibold" /></Card>
        </div>
        <Field label="Payment"><Segmented value={pay} onChange={setPay} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'udhar', label: 'Udhar' }]} /></Field>
      </div>
    </Sheet>
  )
}

export function PreorderList() {
  const { d } = useStore()
  const [adding, setAdding] = useState(false)
  const open = d.preorders.filter((p) => p.status !== 'delivered')
  const done = d.preorders.filter((p) => p.status === 'delivered')
  return (
    <div>
      <Btn block variant="primary" onClick={() => setAdding(true)}><Plus size={18} />New pre-order</Btn>
      <div className="mt-3 space-y-3">{open.map((p) => <PreorderCard key={p.id} p={p} />)}</div>
      {!open.length && <div className="mt-3"><Empty text="No open pre-orders." /></div>}
      {done.length > 0 && (
        <details className="mt-6">
          <summary className="flex min-h-12 cursor-pointer items-center text-[13px] font-semibold uppercase tracking-wide text-muted">Delivered ({done.length})</summary>
          <div className="space-y-3">{done.map((p) => <PreorderCard key={p.id} p={p} />)}</div>
        </details>
      )}
      {adding && <NewPreorderSheet onClose={() => setAdding(false)} />}
    </div>
  )
}
