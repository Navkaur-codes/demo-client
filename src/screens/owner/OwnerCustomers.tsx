import { useMemo, useState } from 'react'
import { Contact, Copy, ListPlus, MessageCircle, Send, UserPlus } from 'lucide-react'
import { customerUdhar, matchesCustomer, saleTotal, udharBalance, useStore } from '../../store'
import type { Customer } from '../../types'
import { Btn, Card, Checkbox, Chip, ChipRow, Empty, Field, Label, LinkBtn, Money, Pill, Row, SearchBox, Sheet } from '../../ui'
import { NewCustomerSheet } from '../../components/customers'
import { UdharCard } from '../../components/udhar'
import { SaleLineRow } from '../../components/sales'
import { addDays, dateShort, dayKey, fill, rupeesShort, waLink } from '../../format'

const FILTERS = [['all', 'All'], ['today', 'Today'], ['week', 'This week'], ['item', 'Bought item'], ['udhar', 'Udhar'], ['offers', 'Offers OK']] as const
type Filter = (typeof FILTERS)[number][0]
interface History { spent: number; last: string; cats: Set<string> }

export default function OwnerCustomers() {
  const { d, toast } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [itemCat, setItemCat] = useState('covers')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [sheet, setSheet] = useState<{ kind: 'customer'; c: Customer } | { kind: 'new' | 'list' | 'offer' } | null>(null)

  const history = useMemo(() => {
    const catOf = new Map(d.items.map((i) => [i.id, i.cat]))
    const m = new Map<string, History>()
    for (const s of d.sales) {
      if (!s.customerId) continue
      const h = m.get(s.customerId) ?? { spent: 0, last: '', cats: new Set<string>() }
      h.spent += saleTotal(s)
      if (s.ts > h.last) h.last = s.ts
      s.lines.forEach((l) => { if (l.itemId) h.cats.add(catOf.get(l.itemId) ?? '') })
      m.set(s.customerId, h)
    }
    return m
  }, [d.sales, d.items])

  const today = dayKey(new Date()), weekAgo = addDays(new Date(), -7).toISOString()
  const list = d.customers.filter((c) => {
    const h = history.get(c.id)
    if (!matchesCustomer(c, q)) return false
    if (filter === 'today') return h && dayKey(h.last) === today
    if (filter === 'week') return h && h.last >= weekAgo
    if (filter === 'item') return h?.cats.has(itemCat)
    if (filter === 'udhar') return customerUdhar(d, c.id) > 0
    if (filter === 'offers') return c.offersOk
    return true
  }).sort((a, b) => (history.get(b.id)?.last ?? '').localeCompare(history.get(a.id)?.last ?? ''))

  const picked = list.filter((c) => sel.has(c.id))
  const toggle = (id: string) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); setSel(n) }
  const exportVcf = () => {
    const vcf = picked.map((c) => `BEGIN:VCARD\nVERSION:3.0\nFN:${c.name}\nTEL;TYPE=CELL:+91${c.phone}\nEND:VCARD`).join('\n')
    const url = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }))
    const a = document.createElement('a'); a.href = url; a.download = `customers-${picked.length}.vcf`; a.click(); URL.revokeObjectURL(url)
    toast(`Exported ${picked.length} contacts`)
  }
  const copyNumbers = () => navigator.clipboard.writeText(picked.map((c) => `+91${c.phone}`).join('\n'))
    .then(() => toast(`Copied ${picked.length} numbers`), () => toast('The browser blocked copying'))

  return (
    <div>
      <div className="flex gap-2">
        <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Name or number" /></div>
        <Btn variant="primary" aria-label="Add customer" onClick={() => setSheet({ kind: 'new' })}><UserPlus size={18} /></Btn>
      </div>
      <div className="mt-2 space-y-2">
        <ChipRow>{FILTERS.map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => { setFilter(k); setSel(new Set()) }}>{l}</Chip>)}</ChipRow>
        {filter === 'item' && <ChipRow>{d.categories.map((c) => <Chip key={c.id} active={itemCat === c.id} onClick={() => setItemCat(c.id)}>{c.name}</Chip>)}</ChipRow>}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <Checkbox label="Select all" checked={list.length > 0 && picked.length === list.length} onChange={(v) => setSel(new Set(v ? list.map((c) => c.id) : []))}>
          <span className="text-sm">Select all ({list.length})</span>
        </Checkbox>
        {picked.length > 0 && <span className="text-sm font-medium text-accent">{picked.length} selected</span>}
      </div>
      {picked.length > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Btn variant="primary" onClick={() => setSheet({ kind: 'offer' })}><Send size={18} />Send offer</Btn>
          <Btn onClick={() => setSheet({ kind: 'list' })}><ListPlus size={18} />Add to list</Btn>
          <Btn onClick={exportVcf}><Contact size={18} />Export .vcf</Btn>
          <Btn onClick={copyNumbers}><Copy size={18} />Copy numbers</Btn>
        </div>
      )}

      {list.length ? (
        <Card>
          {list.map((c) => {
            const h = history.get(c.id), ud = customerUdhar(d, c.id)
            const pre = d.preorders.some((p) => p.customerId === c.id && p.status !== 'delivered')
            return (
              <div key={c.id} className="flex items-center border-b border-line pl-1 last:border-0">
                <Checkbox label={`Select ${c.name}`} checked={sel.has(c.id)} onChange={() => toggle(c.id)} />
                <button onClick={() => setSheet({ kind: 'customer', c })} className="min-w-0 flex-1 py-3 pr-4 text-left">
                  <div className="truncate font-medium">{c.name}</div>
                  <Label><span className="num">+91 {c.phone}</span>{h && <> · {rupeesShort(h.spent)} · last {dateShort(h.last)}</>}</Label>
                  {(pre || ud > 0 || c.offersOk) && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {ud > 0 && <Pill tone="bad">Udhar <Money v={ud} /></Pill>}
                      {pre && <Pill tone="accent">Pre-order</Pill>}
                      {c.offersOk && <Pill>Offers OK</Pill>}
                    </div>
                  )}
                </button>
              </div>
            )
          })}
        </Card>
      ) : <Empty text="No customers match this filter." />}
      {d.lists.length > 0 && <div className="mt-4"><Label>Lists: {d.lists.map((l) => `${l.name} (${l.ids.length})`).join(' · ')}</Label></div>}

      {sheet?.kind === 'customer' && <CustomerSheet c={sheet.c} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'new' && <NewCustomerSheet onClose={() => setSheet(null)} onSaved={() => setSheet(null)} />}
      {sheet?.kind === 'list' && <AddToListSheet ids={picked.map((c) => c.id)} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'offer' && <OfferQueue people={picked} onClose={() => setSheet(null)} />}
    </div>
  )
}

function CustomerSheet({ c, onClose }: { c: Customer; onClose: () => void }) {
  const { d } = useStore()
  const sales = d.sales.filter((s) => s.customerId === c.id).sort((a, b) => b.ts.localeCompare(a.ts))
  const days = [...new Set(sales.map((s) => dayKey(s.ts)))].slice(0, 15)
  const udhar = d.udhar.filter((u) => u.customerId === c.id && udharBalance(u) > 0)
  const pre = d.preorders.filter((p) => p.customerId === c.id)
  return (
    <Sheet onClose={onClose} title={c.name}>
      <div className="space-y-4">
        <Label><span className="num">+91 {c.phone}</span> · {c.offersOk ? 'offers OK' : 'no offers'}</Label>
        <div className="grid grid-cols-2 gap-2">
          <LinkBtn href={`tel:+91${c.phone}`}>Call</LinkBtn>
          <LinkBtn variant="soft" href={waLink(c.phone, `Hi ${c.name.split(' ')[0]}, `)}><MessageCircle size={18} />WhatsApp</LinkBtn>
        </div>
        {udhar.map((u) => <UdharCard key={u.id} u={u} />)}
        {pre.length > 0 && <Card>{pre.map((p) => <Row key={p.id} title={`Pre-order · ${p.item}`} sub={`${p.model} · ${dateShort(p.createdAt)}`} right={<Pill tone={p.status === 'delivered' ? 'ok' : 'accent'}>{p.status}</Pill>} />)}</Card>}
        <div>
          <h4 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">Bought, by day</h4>
          {days.length ? days.map((k) => (
            <div key={k} className="mb-3">
              <div className="mb-1"><Label>{dateShort(k)}</Label></div>
              <Card>{sales.filter((s) => dayKey(s.ts) === k).flatMap((s) => s.lines.map((l, i) => <SaleLineRow key={s.id + i} s={s} l={l} owner />))}</Card>
            </div>
          )) : <Empty text="No purchases yet." />}
        </div>
      </div>
    </Sheet>
  )
}

function AddToListSheet({ onClose, ids }: { onClose: () => void; ids: string[] }) {
  const { d, set, toast } = useStore()
  const [name, setName] = useState('')
  const addTo = (listId?: string) => {
    if (listId) set((x) => ({ ...x, lists: x.lists.map((l) => (l.id === listId ? { ...l, ids: [...new Set([...l.ids, ...ids])] } : l)) }))
    else set((x) => ({ ...x, lists: [...x.lists, { id: `l${Date.now()}`, name: name.trim(), ids }] }))
    toast(`${ids.length} added to ${listId ? d.lists.find((l) => l.id === listId)?.name : name.trim()}`)
    onClose()
  }
  return (
    <Sheet onClose={onClose} title={`Add ${ids.length} to a list`}>
      <div className="space-y-4">
        <Card>{d.lists.map((l) => <Row key={l.id} title={l.name} sub={`${l.ids.length} people`} onClick={() => addTo(l.id)} />)}</Card>
        <Field label="Or a new list"><div className="flex gap-2"><input className="inp flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Diwali offers" /><Btn variant="primary" disabled={!name.trim()} onClick={() => addTo()}>Create</Btn></div></Field>
      </div>
    </Sheet>
  )
}

// One customer per screen: Open WhatsApp, send there, come back, Next. Skips anyone without "offers OK".
function OfferQueue({ onClose, people }: { onClose: () => void; people: Customer[] }) {
  const { d, toast } = useStore()
  const [tpl, setTpl] = useState('t3')
  const [i, setI] = useState(-1)
  const ok = people.filter((p) => p.offersOk)
  const body = d.templates.find((t) => t.id === tpl)?.body ?? ''
  const cur = ok[i]
  const text = cur ? fill(body, { name: cur.name.split(' ')[0], shop: d.settings.shopName }) : ''
  const next = () => { if (i + 1 < ok.length) setI(i + 1); else { toast(`Offer queue done · ${ok.length} opened`); onClose() } }
  return (
    <Sheet onClose={onClose} title={cur ? `${i + 1} of ${ok.length}` : 'Send offer'} onBack={i > 0 ? () => setI(i - 1) : undefined}>
      {cur ? (
        <div className="space-y-4">
          <div className="h-1.5 rounded-full bg-page"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${((i + 1) / ok.length) * 100}%` }} /></div>
          <div><div className="text-xl font-semibold">{cur.name}</div><Label><span className="num">+91 {cur.phone}</span></Label></div>
          <Card className="whitespace-pre-wrap p-3 text-sm">{text}</Card>
          <LinkBtn variant="primary" block href={waLink(cur.phone, text)}><MessageCircle size={18} />Open WhatsApp</LinkBtn>
          <Btn block onClick={next}>{i + 1 < ok.length ? 'Next' : 'Finish'}</Btn>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Template"><ChipRow>{d.templates.filter((t) => t.id !== 't4').map((t) => <Chip key={t.id} active={tpl === t.id} onClick={() => setTpl(t.id)}>{t.name}</Chip>)}</ChipRow></Field>
          <Card className="whitespace-pre-wrap p-3 text-sm">{body}</Card>
          <div className="text-sm">{ok.length} will get it{people.length > ok.length && <span className="text-muted"> · {people.length - ok.length} skipped (no “offers OK”)</span>}</div>
          <Btn variant="primary" block disabled={!ok.length} onClick={() => setI(0)}>Start · one customer per screen</Btn>
        </div>
      )}
    </Sheet>
  )
}
