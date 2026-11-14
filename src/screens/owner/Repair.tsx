import { useState } from 'react'
import { Plus } from 'lucide-react'
import { findCode, useStore } from '../../store'
import type { RepairCode } from '../../types'
import { Btn, Card, Empty, Field, Label, MoneyInput, Row, SearchBox, Sheet } from '../../ui'
import { CostReveal } from '../../components/cost'
import { monthKey } from '../../format'

// Only the owner sets repair codes and their cost. Workers bill them by code on the Bill screen.
export default function Repair() {
  const { d } = useStore()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<RepairCode | 'new' | null>(null)
  const month = monthKey(new Date())
  const doneThisMonth = (code: string) => d.sales.filter((s) => monthKey(s.ts) === month).flatMap((s) => s.lines).filter((l) => l.kind === 'repair' && l.code === code).reduce((a, l) => a + l.qty, 0)
  const s = q.trim().toLowerCase()
  const list = d.repairs.filter((r) => !s || `${r.code} ${r.name}`.toLowerCase().includes(s))
  return (
    <div>
      <div className="flex gap-2">
        <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Code or repair" /></div>
        <Btn variant="primary" onClick={() => setEditing('new')}><Plus size={18} />Add code</Btn>
      </div>
      <div className="mb-2 mt-3"><Label>{list.length} repair codes · sales and profit per code are in Analytics</Label></div>
      {list.length ? (
        <Card>
          {list.map((r) => (
            <Row key={r.code} title={<><b className="num">{r.code}</b> · {r.name}</>} sub={`Done ${doneThisMonth(r.code)} times this month`} onClick={() => setEditing(r)}>
              <div onClick={(e) => e.stopPropagation()}><CostReveal name={`${r.code} · ${r.name}`} rows={[{ cost: r.cost }]} /></div>
            </Row>
          ))}
        </Card>
      ) : <Empty text="No repair codes yet. Add the first one." />}
      {editing && <RepairCodeSheet code={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function RepairCodeSheet({ code, onClose }: { code?: RepairCode; onClose: () => void }) {
  const { d, set, toast, log } = useStore()
  const [c, setC] = useState(code?.code ?? '')
  const [name, setName] = useState(code?.name ?? '')
  const [cost, setCost] = useState(code ? String(code.cost) : '')
  const taken = c !== code?.code && findCode(d, c)
  const ok = c.length >= 2 && !taken && name.trim() && cost !== ''
  const save = () => {
    const next: RepairCode = { code: c, name: name.trim(), cost: Number(cost) }
    set((x) => ({ ...x, repairs: code ? x.repairs.map((r) => (r.code === code.code ? next : r)) : [...x.repairs, next] }))
    log(`${code ? 'Edited' : 'Added'} repair code · ${next.code} ${next.name}`, 'stock')
    toast(`Repair code ${code ? 'saved' : 'added'} · ${next.code}`)
    onClose()
  }
  const remove = () => {
    const prev = d.repairs
    set((x) => ({ ...x, repairs: x.repairs.filter((r) => r.code !== code!.code) }))
    log(`Deleted repair code · ${code!.code}`, 'stock')
    toast(`Deleted ${code!.code}`, () => set((x) => ({ ...x, repairs: prev })))
    onClose()
  }
  return (
    <Sheet onClose={onClose} title={code ? `Edit ${code.code}` : 'New repair code'}
      footer={<div className="grid grid-cols-2 gap-2">{code ? <Btn variant="danger" onClick={remove}>Delete</Btn> : <Btn onClick={onClose}>Cancel</Btn>}<Btn variant="primary" disabled={!ok} onClick={save}>Save</Btn></div>}>
      <div className="space-y-4">
        <Field label="Code" hint="letter + number, e.g. F5" error={taken && `${c} is already used`}>
          <input className="inp num uppercase tracking-widest" value={c} maxLength={4} autoFocus={!code} onChange={(e) => setC(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
        </Field>
        <Field label="Repair"><input className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Folder change · A35 (copy)" /></Field>
        <Field label="Cost price" hint="owner only"><MoneyInput value={cost} onChange={setCost} /></Field>
        <p className="text-[13px] text-muted">Workers see the code and name only. They type the repair charge when they bill it.</p>
      </div>
    </Sheet>
  )
}
