import { useState } from 'react'
import { MessageCircle, Phone, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Item, Preorder } from '../types'
import { Btn, Card, Empty, Field, Label, LinkBtn, Money, MoneyInput, Pill, Segmented, Sheet, cx } from '../ui'
import { CustomerPicker } from './customers'
import { MessageSheet } from './messages'
import { dateShort, rupees } from '../format'

const STAGES: { id: Preorder['status']; label: string }[] = [
  { id: 'advance', label: 'Advance' }, { id: 'bought', label: 'Bought' }, { id: 'ready', label: 'Ready' }, { id: 'delivered', label: 'Delivered' },
]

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
    set((x) => ({ ...x, preorders: [{ id: `p${now}`, customerId: cust, item: what.trim(), model: model.trim() || 'Any', total: Number(total), advance: Number(adv), status: 'advance', createdAt: new Date(now).toISOString(), due: new Date(now + 3 * 864e5).toISOString(), by: session!.name }, ...x.preorders] }))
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
  const { d, set, toast } = useStore()
  const c = d.customers.find((x) => x.id === p.customerId)!
  const [sheet, setSheet] = useState<'tell' | 'deliver' | null>(null)
  const idx = STAGES.findIndex((s) => s.id === p.status)
  const bal = p.total - p.advance
  const setStatus = (status: Preorder['status']) => set((x) => ({ ...x, preorders: x.preorders.map((y) => (y.id === p.id ? { ...y, status } : y)) }))
  const move = (status: Preorder['status'], msg: string) => { setStatus(status); toast(msg, () => setStatus(p.status)) }
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{p.item}</div>
          <Label>{p.model} · {c.name} · due {dateShort(p.due)}</Label>
        </div>
        <Pill tone={p.status === 'delivered' ? 'ok' : p.status === 'ready' ? 'accent' : 'warn'}>{STAGES[idx].label}</Pill>
      </div>
      <div className="mt-3 flex gap-1">{STAGES.map((s, i) => <span key={s.id} className={cx('h-1.5 flex-1 rounded-full', i <= idx ? 'bg-accent' : 'bg-line')} />)}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div><Label>Total</Label><Money v={p.total} className="font-semibold" /></div>
        <div><Label>Advance</Label><Money v={p.advance} className="font-semibold" /></div>
        <div><Label>Balance</Label><Money v={bal} className={cx('font-semibold', bal > 0 && 'text-warn')} /></div>
      </div>
      {p.status !== 'delivered' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {p.status === 'advance' && <Btn variant="primary" className="col-span-2" onClick={() => move('bought', 'Marked bought')}>Mark bought</Btn>}
          {p.status === 'bought' && <Btn variant="primary" className="col-span-2" onClick={() => move('ready', 'Marked ready · tell the customer')}>Mark ready</Btn>}
          {p.status === 'ready' && (
            <>
              <Btn variant="soft" onClick={() => setSheet('tell')}><MessageCircle size={18} />Tell customer</Btn>
              <LinkBtn href={`tel:+91${c.phone}`}><Phone size={18} />Call</LinkBtn>
              <Btn variant="primary" className="col-span-2" onClick={() => setSheet('deliver')}>Delivered · collect {rupees(bal)}</Btn>
            </>
          )}
        </div>
      )}
      {sheet === 'tell' && <MessageSheet title="Tell customer" onClose={() => setSheet(null)} phone={c.phone} templateId="t1" values={{ name: c.name.split(' ')[0], item: `${p.item} (${p.model})`, balance: String(bal) }} />}
      {sheet === 'deliver' && <CollectSheet amount={bal} onClose={() => setSheet(null)} onSave={(pay) => { setSheet(null); move('delivered', `Delivered · collected ${rupees(bal)} by ${pay}`) }} />}
    </Card>
  )
}

function CollectSheet({ onClose, amount, onSave }: { onClose: () => void; amount: number; onSave: (pay: 'Cash' | 'UPI') => void }) {
  const [pay, setPay] = useState<'Cash' | 'UPI'>('Cash')
  return (
    <Sheet onClose={onClose} title="Deliver and collect balance" footer={<Btn variant="primary" block onClick={() => onSave(pay)}>Save</Btn>}>
      <div className="py-2 text-center"><Label>Collect</Label><div className="text-[34px] font-semibold"><Money v={amount} /></div></div>
      <Segmented value={pay} onChange={setPay} options={[{ value: 'Cash', label: 'Cash' }, { value: 'UPI', label: 'UPI' }]} />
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
