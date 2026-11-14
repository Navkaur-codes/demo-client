import { useState } from 'react'
import { FileSpreadsheet, Plus } from 'lucide-react'
import { useStore } from '../../store'
import type { Item } from '../../types'
import { Btn, Card, Chip, ChipRow, Field, MoneyInput, NumInput, Pill, QtyPill, Row, Segmented, Sheet } from '../../ui'
import { StockBrowser } from '../../components/stock'
import { AddReorderSheet, ReorderList } from '../../components/reorder'
import { CostReveal } from '../../components/cost'
import { AddItemSheet } from './AddItemSheet'
import { ImportSheet } from './ImportSheet'

type Open = { kind: 'add'; name: string } | { kind: 'import' } | { kind: 'restock' | 'detail' | 'reorder'; item: Item } | { kind: 'done'; id: string }

// Cost rows for the ⓘ reveal: one per quality code, or one for a simple item.
const costRows = (it: Item) => it.codes ?? [{ cost: it.cost ?? 0, min: it.min }]

export default function OwnerStock() {
  const { d } = useStore()
  const [seg, setSeg] = useState<'items' | 'reorder'>('items')
  const [open, setOpen] = useState<Open | null>(null)
  const close = () => setOpen(null)
  // Sheets get the live item, so they reflect changes made while open.
  const live = (it: Item) => d.items.find((x) => x.id === it.id) ?? it

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="primary" onClick={() => setOpen({ kind: 'add', name: '' })}><Plus size={18} />Add item</Btn>
        <Btn onClick={() => setOpen({ kind: 'import' })}><FileSpreadsheet size={18} />Import Excel</Btn>
      </div>
      <div className="mt-3"><Segmented value={seg} onChange={setSeg} options={[{ value: 'items', label: `Items (${d.items.length})` }, { value: 'reorder', label: `Reorder (${d.reorders.length})` }]} /></div>
      <div className="mt-3">
        {seg === 'items' ? (
          <StockBrowser onRow={(item) => setOpen({ kind: 'detail', item })}
            extra={(item) => (
              // Taps here act on the buttons, not the row.
              <div className="mt-1 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                <CostReveal name={item.name} rows={costRows(item)} />
                <Btn size="sm" onClick={() => setOpen({ kind: 'restock', item })}>Restock</Btn>
              </div>
            )} />
        ) : <ReorderList onDone={(id) => setOpen({ kind: 'done', id })} />}
      </div>
      {open?.kind === 'add' && <AddItemSheet initialName={open.name} onClose={close} />}
      {open?.kind === 'import' && <ImportSheet onClose={close} />}
      {open?.kind === 'restock' && <RestockSheet item={live(open.item)} onClose={close} />}
      {open?.kind === 'reorder' && <AddReorderSheet item={live(open.item)} onClose={close} />}
      {open?.kind === 'detail' && <ItemSheet item={live(open.item)} onClose={close} onAction={(kind) => setOpen({ kind, item: open.item })} />}
      {open?.kind === 'done' && <DoneSheet id={open.id} onClose={close} onNewItem={(name) => setOpen({ kind: 'add', name })} />}
    </div>
  )
}

function ItemSheet({ item, onClose, onAction }: { item: Item; onClose: () => void; onAction: (kind: 'restock' | 'reorder') => void }) {
  const { d, set, toast } = useStore()
  const [low, setLow] = useState(String(item.lowAt))
  const catName = d.categories.find((c) => c.id === item.cat)?.name
  const saveLow = (wholeCategory: boolean) => {
    const n = Number(low)
    set((x) => ({ ...x, items: x.items.map((i) => ((wholeCategory ? i.cat === item.cat : i.id === item.id) ? { ...i, lowAt: n } : i)) }))
    toast(wholeCategory ? `Low alert set to ${n} for all ${catName}` : `Low alert set to ${n}`)
  }
  return (
    <Sheet onClose={onClose} title={item.name}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2"><QtyPill item={item} /><Pill>{catName}</Pill><Pill>{item.loc}</Pill></div>
        <Card>
          <Row title="Fits" sub={item.fits.join(', ')} />
          <Row title="Suggested price" right={<span className="num font-semibold">₹{item.price}</span>} />
          {item.codes?.map((c) => <Row key={c.code} title={<><b className="num">{c.code}</b> · {c.label}</>} right={c.qty != null && <span className="num text-muted">{c.qty} left</span>} />)}
        </Card>
        <CostReveal name={item.name} rows={costRows(item)} />
        <Field label="Show “Low” when qty is at or below">
          <div className="flex gap-2"><div className="w-24"><NumInput value={low} onChange={setLow} /></div><Btn onClick={() => saveLow(false)}>Save</Btn><Btn variant="ghost" onClick={() => saveLow(true)}>Apply to {catName}</Btn></div>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="primary" onClick={() => onAction('restock')}>Restock</Btn>
          <Btn onClick={() => onAction('reorder')}>Add to reorder</Btn>
        </div>
      </div>
    </Sheet>
  )
}

// Adds qty to an item (or to one quality of a coded item) and optionally updates its cost.
function addStock(it: Item, qty: number, cost: number, code?: string): Item {
  return {
    ...it, qty: it.qty + qty, outAt: undefined,
    cost: !it.codes && cost ? cost : it.cost,
    codes: it.codes?.map((c) => (c.code === code ? { ...c, qty: (c.qty ?? 0) + qty, cost: cost || c.cost } : c)),
  }
}

function RestockSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const { set, toast, log } = useStore()
  const [qty, setQty] = useState('10')
  const [cost, setCost] = useState('')
  const [code, setCode] = useState(item.codes?.[0].code)
  const save = () => {
    const n = Number(qty)
    set((x) => ({ ...x, items: x.items.map((i) => (i.id === item.id ? addStock(i, n, Number(cost), code) : i)) }))
    log(`Restocked ${item.name}${code ? ` (${code})` : ''} +${n}`, 'stock')
    toast(`Restocked · ${item.name} now ${item.qty + n}`, () => set((x) => ({ ...x, items: x.items.map((i) => (i.id === item.id ? item : i)) })))
    onClose()
  }
  return (
    <Sheet onClose={onClose} title={`Restock · ${item.name}`} footer={<Btn variant="primary" block onClick={save} disabled={!Number(qty)}>Add to stock</Btn>}>
      <div className="space-y-4">
        <div className="text-muted">In stock now: <b className="num text-ink">{item.qty}</b> · {item.loc}</div>
        {item.codes && <Field label="Quality"><ChipRow>{item.codes.map((c) => <Chip key={c.code} active={code === c.code} onClick={() => setCode(c.code)}>{c.code} · {c.label}</Chip>)}</ChipRow></Field>}
        <Field label="Qty bought"><NumInput value={qty} onChange={setQty} /></Field>
        <Field label="Purchase cost per piece" hint="owner only"><MoneyInput value={cost} onChange={setCost} placeholder="Leave blank to keep the old cost" /></Field>
      </div>
    </Sheet>
  )
}

function DoneSheet({ id, onClose, onNewItem }: { id: string; onClose: () => void; onNewItem: (name: string) => void }) {
  const { d, set, toast, log } = useStore()
  const r = d.reorders.find((x) => x.id === id)!
  const it = d.items.find((i) => i.id === r.itemId)
  const [qty, setQty] = useState(String(r.qty))
  const [cost, setCost] = useState('')
  const save = () => {
    if (!it) return
    const n = Number(qty)
    set((x) => ({ ...x, reorders: x.reorders.filter((y) => y.id !== id), items: x.items.map((i) => (i.id === it.id ? addStock(i, n, Number(cost), i.codes?.[0].code) : i)) }))
    log(`Reorder done · ${it.name} +${n}`, 'stock')
    toast(`${it.name} +${n} · stock now ${it.qty + n}`)
    onClose()
  }
  return (
    <Sheet onClose={onClose} title="Received · add to stock"
      footer={it ? <Btn variant="primary" block onClick={save} disabled={!Number(qty)}>Add to stock and remove from list</Btn> : <Btn variant="primary" block onClick={() => onNewItem(r.text)}>Add as a new item</Btn>}>
      <div className="space-y-4">
        <Card><Row title={r.text} sub={<>Asked {r.qty} · by {r.by}{it && <> · now {it.qty} in stock</>}</>} /></Card>
        {it ? (
          <>
            <Field label="Qty bought"><NumInput value={qty} onChange={setQty} /></Field>
            <Field label="Cost per piece" hint="owner only"><MoneyInput value={cost} onChange={setCost} placeholder="Optional" /></Field>
          </>
        ) : <p className="text-muted">This was typed in by hand and is not in stock yet. Add it as a new item.</p>}
      </div>
    </Sheet>
  )
}
