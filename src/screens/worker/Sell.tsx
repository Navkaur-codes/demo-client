import { useState } from 'react'
import { Plus, Search, Trash2 } from 'lucide-react'
import { useStore } from '../../store'
import type { Data, Item, Pay, PriceCode, Sale } from '../../types'
import { Btn, Card, Field, Label, MoneyInput, Segmented, Stepper } from '../../ui'
import { CustomerPicker } from '../../components/customers'
import { ItemPickerSheet } from '../../components/stock'
import { rupees } from '../../format'

interface Line { key: number; item: Item; code?: PriceCode; qty: number; price: string }

const findCode = (items: Item[], code: string) => {
  for (const it of items) { const pc = it.codes?.find((c) => c.code === code); if (pc) return { it, pc } }
}
// Qty left for an item, or for one quality of a coded item when that quality tracks its own qty.
const available = (d: Data, itemId: string, code?: string) => {
  const it = d.items.find((x) => x.id === itemId)!
  return it.codes?.find((c) => c.code === code)?.qty ?? it.qty
}

export default function Sell() {
  const { d, set, session, toast } = useStore()
  const [lines, setLines] = useState<Line[]>([])
  const [code, setCode] = useState('')
  const [picking, setPicking] = useState(false)
  const [cust, setCust] = useState<string | null>(null)
  const [pay, setPay] = useState<Pay>('cash')
  const [err, setErr] = useState('')

  const hit = code.length >= 2 ? findCode(d.items, code) : undefined
  const total = lines.reduce((a, l) => a + l.qty * Number(l.price), 0)
  const updateLine = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  const addLine = (item: Item, codeId?: string) => {
    const pc = item.codes?.find((c) => c.code === codeId)
    if (available(d, item.id, pc?.code) <= 0) return setErr(`${pc?.code ?? item.name} is out of stock`)
    const same = lines.find((l) => l.item.id === item.id && l.code === pc)
    if (same) updateLine(same.key, { qty: same.qty + 1 })
    else setLines([...lines, { key: Date.now(), item, code: pc, qty: 1, price: String(pc ? Math.round(pc.min * 1.15 / 10) * 10 : item.price) }])
    setErr(''); setCode('')
  }

  const save = () => {
    if (!lines.length) return setErr('Add at least one item')
    if (lines.some((l) => !Number(l.price))) return setErr('Enter the price sold at for every item')
    const short = lines.find((l) => l.qty > available(d, l.item.id, l.code?.code))
    if (short) return setErr(`Only ${available(d, short.item.id, short.code?.code)} of ${short.item.name} left`)
    if (pay === 'udhar' && !cust) return setErr('Pick a customer for udhar')

    const ts = new Date().toISOString()
    const sale: Sale = {
      id: `s${Date.now()}`, ts, worker: session!.name, customerId: cust ?? undefined, pay,
      lines: lines.map((l) => ({ itemId: l.item.id, name: l.item.name, code: l.code?.code, qty: l.qty, price: Number(l.price), cost: l.code?.cost ?? l.item.cost ?? 0, min: l.code?.min ?? l.item.min ?? 0 })),
    }
    const items = d.items.map((it) => {
      const mine = lines.filter((l) => l.item.id === it.id)
      if (!mine.length) return it
      const qty = Math.max(0, it.qty - mine.reduce((a, l) => a + l.qty, 0))
      const codes = it.codes?.map((c) => { const m = mine.find((l) => l.code?.code === c.code); return m && c.qty != null ? { ...c, qty: c.qty - m.qty } : c })
      return { ...it, qty, codes, outAt: qty === 0 ? ts : it.outAt }
    })
    const udhar = pay === 'udhar' ? [{ id: `u${Date.now()}`, customerId: cust!, amount: total, original: total, createdAt: ts, by: session!.name, note: lines.map((l) => l.item.name).join(' + '), payments: [], edits: [] }, ...d.udhar] : d.udhar
    const prev = { items: d.items, sales: d.sales, udhar: d.udhar }
    set((x) => ({ ...x, items, sales: [...x.sales, sale], udhar }))
    const first = items.find((i) => i.id === lines[0].item.id)!
    const left = first.codes?.find((c) => c.code === lines[0].code?.code)?.qty ?? first.qty
    toast(`Sale saved · ${left} left`, () => set((x) => ({ ...x, ...prev })))
    setLines([]); setCust(null); setPay('cash'); setErr('')
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <Field label="Type a price code" hint="e.g. OA, IB, BA">
          <div className="flex gap-2">
            <input className="inp num flex-1 uppercase tracking-widest" value={code} placeholder="OA" maxLength={4} autoCapitalize="characters"
              onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setErr('') }} onKeyDown={(e) => e.key === 'Enter' && hit && addLine(hit.it, hit.pc.code)} />
            <Btn variant="primary" disabled={!hit} onClick={() => hit && addLine(hit.it, hit.pc.code)}>Add</Btn>
          </div>
        </Field>
        <div className="mt-2 min-h-6 text-sm">
          {hit ? <span><b className="num">{hit.pc.code}</b> → {hit.pc.label} · {hit.it.name} · {available(d, hit.it.id, hit.pc.code)} left</span>
            : <span className="text-muted">{code.length >= 2 ? `No item with code ${code}` : 'Or pick an item by name.'}</span>}
        </div>
        <Btn block className="mt-1" onClick={() => setPicking(true)}><Search size={18} />Search item</Btn>
      </Card>

      {lines.map((l) => (
        <Card key={l.key} className="p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{l.item.name}</div>
              <Label>{l.code ? <><b className="num">{l.code.code}</b> · {l.code.label}</> : 'No code'} · {l.item.loc} · {available(d, l.item.id, l.code?.code)} in stock</Label>
            </div>
            <button aria-label="Remove item" onClick={() => setLines(lines.filter((y) => y.key !== l.key))} className="flex h-12 w-12 items-center justify-center rounded-xl text-muted active:bg-page"><Trash2 size={18} /></button>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <Field label="Qty"><Stepper value={l.qty} max={available(d, l.item.id, l.code?.code)} onChange={(qty) => updateLine(l.key, { qty })} /></Field>
            <div className="flex-1"><Field label="Price sold at (each)"><MoneyInput value={l.price} onChange={(price) => updateLine(l.key, { price })} /></Field></div>
          </div>
        </Card>
      ))}
      {lines.length > 0 && <Btn block variant="ghost" onClick={() => setPicking(true)}><Plus size={18} />Add another item</Btn>}

      <Field label={pay === 'udhar' ? 'Customer (required for udhar)' : 'Customer'}><CustomerPicker value={cust} onChange={setCust} required={pay === 'udhar'} /></Field>
      <Field label="Payment">
        <Segmented value={pay} onChange={(v) => { setPay(v); setErr('') }} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'udhar', label: 'Udhar' }]} />
      </Field>

      {/* Sits just above the 60px bottom tab bar on phones. */}
      <div className="sticky bottom-[61px] z-20 -mx-4 border-t border-line bg-card px-4 py-3 md:bottom-0 md:mx-0 md:rounded-card md:border">
        {err && <div className="mb-2 text-sm text-bad">{err}</div>}
        <div className="flex items-center gap-3">
          <div>
            <Label>Total · {lines.reduce((a, l) => a + l.qty, 0)} items{pay === 'udhar' && ' · udhar'}</Label>
            <div className="text-[28px] font-semibold leading-none num">{rupees(total)}</div>
          </div>
          <Btn variant="primary" className="ml-auto flex-1" onClick={save}>Save sale</Btn>
        </div>
      </div>

      {picking && <ItemPickerSheet onClose={() => setPicking(false)} onPick={addLine} />}
    </div>
  )
}
