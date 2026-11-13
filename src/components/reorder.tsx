import { useState } from 'react'
import { MessageCircle, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Item } from '../types'
import { Btn, Card, Empty, Field, LinkBtn, NumInput, Pill, Row, Sheet } from '../ui'
import { ItemPickerSheet } from './stock'
import { dateShort, fill, waLink } from '../format'

export function AddReorderSheet({ onClose, item }: { onClose: () => void; item?: Item }) {
  const { set, session, toast } = useStore()
  const [qty, setQty] = useState('5')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState(item)
  const [picking, setPicking] = useState(false)
  const name = picked?.name ?? text.trim()
  const save = () => {
    set((x) => ({ ...x, reorders: [{ id: `r${Date.now()}`, itemId: picked?.id, text: name, qty: Number(qty), by: session!.name, ts: new Date().toISOString() }, ...x.reorders] }))
    toast(`Added to reorder · ${name}`)
    onClose()
  }
  if (picking) return <ItemPickerSheet allowOut title="Pick item to reorder" onClose={() => setPicking(false)} onPick={setPicked} />
  return (
    <Sheet onClose={onClose} title="Add to reorder list" footer={<Btn variant="primary" block onClick={save} disabled={!name || !Number(qty)}>Add to list</Btn>}>
      <div className="space-y-4">
        {picked ? (
          <Card><Row title={picked.name} sub={`${picked.loc} · now ${picked.qty}`} right={<Btn size="sm" variant="ghost" onClick={() => setPicked(undefined)}>Change</Btn>} /></Card>
        ) : (
          <>
            <Btn block onClick={() => setPicking(true)}>Pick from stock</Btn>
            <Field label="…or type what to order"><input className="inp" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Pixel 8a armor cover" /></Field>
          </>
        )}
        <Field label="Qty needed"><NumInput value={qty} onChange={setQty} /></Field>
      </div>
    </Sheet>
  )
}

// Worker: add + send to supplier. Owner also gets Done (adds to stock) and Delete.
export function ReorderList({ onDone }: { onDone?: (id: string) => void }) {
  const { d, set, toast } = useStore()
  const [adding, setAdding] = useState(false)
  const listText = fill(d.templates.find((t) => t.id === 't4')?.body ?? '{items}', { shop: d.settings.shopName, items: d.reorders.map((r, i) => `${i + 1}. ${r.text} × ${r.qty}`).join('\n') })
  const remove = (id: string) => {
    const prev = d.reorders
    set((x) => ({ ...x, reorders: x.reorders.filter((y) => y.id !== id) }))
    toast('Removed from reorder list', () => set((x) => ({ ...x, reorders: prev })))
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={() => setAdding(true)}><Plus size={18} />Add item</Btn>
        <LinkBtn variant="primary" href={waLink(d.settings.supplierPhone, listText)}><MessageCircle size={18} />Send on WhatsApp</LinkBtn>
      </div>
      <div className="mt-3">
        {d.reorders.length ? (
          <Card>
            {d.reorders.map((r) => {
              const it = d.items.find((i) => i.id === r.itemId)
              return (
                <Row key={r.id} title={r.text} sub={<>Qty {r.qty} · {r.by} · {dateShort(r.ts)}{it && <> · now {it.qty}</>}</>} right={!onDone && <Pill tone="warn">Pending</Pill>}>
                  {onDone && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Btn size="sm" variant="primary" onClick={() => onDone(r.id)}>Done · add to stock</Btn>
                      <Btn size="sm" variant="danger" onClick={() => remove(r.id)}>Delete</Btn>
                    </div>
                  )}
                </Row>
              )
            })}
          </Card>
        ) : <Empty text="Reorder list is empty." />}
      </div>
      {!onDone && <p className="mt-3 text-[13px] text-muted">Only the owner marks items as received and adds them to stock.</p>}
      {adding && <AddReorderSheet onClose={() => setAdding(false)} />}
    </div>
  )
}
