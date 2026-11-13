import { useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { customerUdhar, matchesCustomer, useStore } from '../store'
import type { Customer } from '../types'
import { Btn, Card, Checkbox, Field, Label, Pill, Row, SearchBox, Sheet } from '../ui'
import { rupees } from '../format'

// Search existing / + new / walk-in. `value` null = walk-in.
export function CustomerPicker({ value, onChange, required }: { value: string | null; onChange: (id: string | null) => void; required?: boolean }) {
  const { d } = useStore()
  const [mode, setMode] = useState<'search' | 'new' | null>(null)
  const cust = d.customers.find((c) => c.id === value)
  const bal = cust ? customerUdhar(d, cust.id) : 0
  return (
    <div>
      {cust ? (
        <Card className="flex items-center gap-3 py-1 pl-4 pr-1">
          <div className="min-w-0 flex-1">
            <div className="font-medium">{cust.name}</div>
            <Label><span className="num">+91 {cust.phone}</span>{bal > 0 && <span className="text-bad"> · udhar {rupees(bal)}</span>}</Label>
          </div>
          <Btn variant="ghost" onClick={() => onChange(null)}>Change</Btn>
        </Card>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <Btn onClick={() => setMode('search')}><Search size={18} />Search</Btn>
          <Btn onClick={() => setMode('new')}><UserPlus size={18} />New</Btn>
          <Btn variant={required ? 'secondary' : 'soft'} disabled={required}>Walk-in</Btn>
        </div>
      )}
      {mode === 'search' && <CustomerSearchSheet onClose={() => setMode(null)} onPick={(id) => { onChange(id); setMode(null) }} onNew={() => setMode('new')} />}
      {mode === 'new' && <NewCustomerSheet onClose={() => setMode(null)} onSaved={(id) => { onChange(id); setMode(null) }} />}
    </div>
  )
}

function CustomerSearchSheet({ onClose, onPick, onNew }: { onClose: () => void; onPick: (id: string) => void; onNew: () => void }) {
  const { d } = useStore()
  const [q, setQ] = useState('')
  const list = d.customers.filter((c) => matchesCustomer(c, q)).slice(0, 40)
  return (
    <Sheet onClose={onClose} title="Find customer" footer={<Btn block onClick={onNew}><UserPlus size={18} />New customer</Btn>}>
      <div className="sticky top-0 z-10 bg-card pb-2"><SearchBox value={q} onChange={setQ} placeholder="Name or last digits of number" autoFocus /></div>
      <Card>
        {list.map((c) => {
          const bal = customerUdhar(d, c.id)
          return <Row key={c.id} title={c.name} sub={<span className="num">+91 {c.phone}</span>} right={bal > 0 && <Pill tone="bad">Udhar {rupees(bal)}</Pill>} onClick={() => onPick(c.id)} />
        })}
        {!list.length && <div className="p-4 text-muted">No one found.</div>}
      </Card>
    </Sheet>
  )
}

// Saves the customer and hands back the new id.
export function NewCustomerSheet({ onClose, onSaved }: { onClose: () => void; onSaved: (id: string) => void }) {
  const { d, set, toast } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [offersOk, setOffersOk] = useState(false)
  const [tried, setTried] = useState(false)
  const dup = d.customers.find((c) => c.phone === phone)
  const phoneErr = phone.length !== 10 ? 'Enter a 10-digit mobile number' : !/^[6-9]/.test(phone) ? 'Indian mobile numbers start with 6–9' : dup ? `Already saved as ${dup.name}` : ''
  const save = () => {
    setTried(true)
    if (!name.trim() || phoneErr) return
    const c: Customer = { id: `c${Date.now()}`, name: name.trim(), phone, offersOk, createdAt: new Date().toISOString() }
    set((x) => ({ ...x, customers: [c, ...x.customers] }))
    toast(`Customer added · ${c.name}`)
    onSaved(c.id)
  }
  return (
    <Sheet onClose={onClose} title="New customer" footer={<Btn variant="primary" block onClick={save}>Save customer</Btn>}>
      <div className="space-y-4">
        <Field label="Name" error={tried && !name.trim() && 'Enter a name'}><input className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul Sharma" autoFocus /></Field>
        <Field label="Mobile number" error={(tried || dup) && phoneErr}>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">+91</span>
            <input className="inp num pl-12" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="98765 43210" />
          </div>
        </Field>
        <Checkbox checked={offersOk} onChange={setOffersOk} label="OK to send offers on WhatsApp">OK to send offers on WhatsApp</Checkbox>
      </div>
    </Sheet>
  )
}
