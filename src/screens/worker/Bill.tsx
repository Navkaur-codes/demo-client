import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { findCode, useStore } from '../../store'
import type { Data, Item, LineKind, Pay, PriceCode, RepairCode, Sale } from '../../types'
import { Btn, Card, Field, Label, MoneyInput, Segmented, Stepper } from '../../ui'
import { CustomerPicker } from '../../components/customers'
import { ItemPickerSheet } from '../../components/stock'
import { RepairPickerSheet, SpotSheet, type SpotItem } from './BillSheets'
import { rupees } from '../../format'

// cost/min are only used when saving; they never show on this screen except an on-spot CP the worker typed.
interface Line { key: number; kind: LineKind; name: string; detail: string; itemId?: string; code?: string; qty: number; price: string; cost: number; min: number }

// Qty left for a stock item, or for one quality of a coded item when that quality tracks its own qty.
const available = (d: Data, itemId: string, code?: string) => {
  const it = d.items.find((x) => x.id === itemId)!
  return it.codes?.find((c) => c.code === code)?.qty ?? it.qty
}
const roundTo10 = (n: number) => Math.round(n / 10) * 10

export default function Bill() {
  const { d, set, session, toast } = useStore()
  const [lines, setLines] = useState<Line[]>([])
  const [code, setCode] = useState('')
  const [sheet, setSheet] = useState<'stock' | 'repair' | 'spot' | null>(null)
  const [cust, setCust] = useState<string | null>(null)
  const [pay, setPay] = useState<Pay>('cash')
  const [err, setErr] = useState('')

  const hit = code.length >= 2 ? findCode(d, code) : undefined
  const total = lines.reduce((a, l) => a + l.qty * Number(l.price), 0)
  const maxQty = (l: Line) => (l.kind === 'stock' ? available(d, l.itemId!, l.code) : 99)
  const add = (line: Omit<Line, 'key' | 'qty'>) => {
    const same = lines.find((l) => l.kind === line.kind && l.name === line.name && l.code === line.code)
    if (same) setLines(lines.map((l) => (l === same ? { ...l, qty: l.qty + 1 } : l)))
    else setLines([...lines, { ...line, key: Date.now(), qty: 1 }])
    setErr(''); setCode('')
  }
  const addStock = (item: Item, pc?: PriceCode) => {
    if (available(d, item.id, pc?.code) <= 0) return setErr(`${pc?.code ?? item.name} is out of stock`)
    add({ kind: 'stock', name: item.name, itemId: item.id, code: pc?.code, detail: pc ? pc.label : item.loc, price: String(pc ? roundTo10(pc.min * 1.15) : item.price), cost: pc?.cost ?? item.cost ?? 0, min: pc?.min ?? item.min ?? 0 })
  }
  const addRepair = (rc: RepairCode) => add({ kind: 'repair', name: rc.name, code: rc.code, detail: 'Repair', price: '', cost: rc.cost, min: 0 })
  const addSpot = (s: SpotItem) => add({ kind: 'spot', name: s.name, detail: `On-spot · CP ${rupees(s.cost)}`, price: String(s.price), cost: s.cost, min: 0 })
  const addByCode = () => {
    if (hit?.kind === 'stock') addStock(hit.item, hit.pc)
    if (hit?.kind === 'repair') addRepair(hit.rc)
  }
  const updateLine = (key: number, patch: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  const save = () => {
    if (!lines.length) return setErr('Add at least one item or repair')
    if (lines.some((l) => !Number(l.price))) return setErr('Enter the price for every line')
    const short = lines.find((l) => l.qty > maxQty(l))
    if (short) return setErr(`Only ${maxQty(short)} of ${short.name} left`)
    if (pay === 'udhar' && !cust) return setErr('Pick a customer for udhar')

    const ts = new Date().toISOString()
    const sale: Sale = {
      id: `s${Date.now()}`, ts, worker: session!.name, customerId: cust ?? undefined, pay,
      lines: lines.map((l) => ({ kind: l.kind, itemId: l.itemId, code: l.code, name: l.name, qty: l.qty, price: Number(l.price), cost: l.cost, min: l.min })),
    }
    const stock = lines.filter((l) => l.kind === 'stock')
    const items = d.items.map((it) => {
      const mine = stock.filter((l) => l.itemId === it.id)
      if (!mine.length) return it
      const qty = Math.max(0, it.qty - mine.reduce((a, l) => a + l.qty, 0))
      const codes = it.codes?.map((c) => { const m = mine.find((l) => l.code === c.code); return m && c.qty != null ? { ...c, qty: c.qty - m.qty } : c })
      return { ...it, qty, codes, outAt: qty === 0 ? ts : it.outAt }
    })
    const udhar = pay === 'udhar' ? [{ id: `u${Date.now()}`, customerId: cust!, amount: total, original: total, createdAt: ts, by: session!.name, note: lines.map((l) => l.name).join(' + '), payments: [], edits: [] }, ...d.udhar] : d.udhar
    const prev = { items: d.items, sales: d.sales, udhar: d.udhar }
    set((x) => ({ ...x, items, sales: [...x.sales, sale], udhar }))
    const first = stock[0] && items.find((i) => i.id === stock[0].itemId)!
    const left = first && (first.codes?.find((c) => c.code === stock[0].code)?.qty ?? first.qty)
    toast(`Bill saved · ${rupees(total)}${first ? ` · ${left} left` : ''}`, () => set((x) => ({ ...x, ...prev })))
    setLines([]); setCust(null); setPay('cash'); setErr('')
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <Field label="Type a code" hint="stock OA · repair F1">
          <div className="flex gap-2">
            <input className="inp num flex-1 uppercase tracking-widest" value={code} placeholder="OA" maxLength={4} autoCapitalize="characters"
              onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setErr('') }} onKeyDown={(e) => e.key === 'Enter' && addByCode()} />
            <Btn variant="primary" disabled={!hit} onClick={addByCode}>Add</Btn>
          </div>
        </Field>
        <div className="mt-2 min-h-6 text-sm">
          {hit?.kind === 'stock' && <span><b className="num">{hit.pc.code}</b> → {hit.pc.label} · {hit.item.name} · {available(d, hit.item.id, hit.pc.code)} left</span>}
          {hit?.kind === 'repair' && <span><b className="num">{hit.rc.code}</b> → {hit.rc.name} · repair</span>}
          {!hit && <span className="text-muted">{code.length >= 2 ? `No stock or repair code ${code}` : 'Or add from the list:'}</span>}
        </div>
        <div className="mt-1 grid grid-cols-3 gap-2">
          <Btn onClick={() => setSheet('stock')}>Stock</Btn>
          <Btn onClick={() => setSheet('repair')}>Repair</Btn>
          <Btn onClick={() => setSheet('spot')}>On-spot</Btn>
        </div>
      </Card>

      {lines.map((l) => (
        <Card key={l.key} className="p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{l.name}</div>
              <Label>{l.code && <><b className="num">{l.code}</b> · </>}{l.kind === 'stock' ? `${l.detail} · ${maxQty(l)} in stock` : l.detail}</Label>
            </div>
            <button aria-label="Remove line" onClick={() => setLines(lines.filter((y) => y.key !== l.key))} className="flex h-12 w-12 items-center justify-center rounded-xl text-muted active:bg-page"><Trash2 size={18} /></button>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <Field label="Qty"><Stepper value={l.qty} max={maxQty(l)} onChange={(qty) => updateLine(l.key, { qty })} /></Field>
            <div className="flex-1"><Field label={l.kind === 'repair' ? 'Repair charge (each)' : 'Price sold at (each)'}><MoneyInput value={l.price} onChange={(price) => updateLine(l.key, { price })} autoFocus={l.kind === 'repair' && !l.price} /></Field></div>
          </div>
        </Card>
      ))}

      <Field label={pay === 'udhar' ? 'Customer (required for udhar)' : 'Customer'}><CustomerPicker value={cust} onChange={setCust} required={pay === 'udhar'} /></Field>
      <Field label="Payment">
        <Segmented value={pay} onChange={(v) => { setPay(v); setErr('') }} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'udhar', label: 'Udhar' }]} />
      </Field>

      {/* Sits just above the 60px bottom tab bar on phones. */}
      <div className="sticky bottom-[61px] z-20 -mx-4 border-t border-line bg-card px-4 py-3 md:bottom-0 md:mx-0 md:rounded-card md:border">
        {err && <div className="mb-2 text-sm text-bad">{err}</div>}
        <div className="flex items-center gap-3">
          <div>
            <Label>Total · {lines.length} {lines.length === 1 ? 'line' : 'lines'}{pay === 'udhar' && ' · udhar'}</Label>
            <div className="text-[28px] font-semibold leading-none num">{rupees(total)}</div>
          </div>
          <Btn variant="primary" className="ml-auto flex-1" onClick={save}>Save bill</Btn>
        </div>
      </div>

      {sheet === 'stock' && <ItemPickerSheet onClose={() => setSheet(null)} onPick={(it, c) => addStock(it, it.codes?.find((x) => x.code === c))} />}
      {sheet === 'repair' && <RepairPickerSheet onClose={() => setSheet(null)} onPick={addRepair} />}
      {sheet === 'spot' && <SpotSheet onClose={() => setSheet(null)} onAdd={addSpot} />}
    </div>
  )
}
