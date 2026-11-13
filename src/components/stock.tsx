import { useState, type ReactNode } from 'react'
import { searchItems, stockState, typeName, useStore } from '../store'
import type { Item } from '../types'
import { Btn, Card, CategoryFilter, Chip, ChipRow, Empty, Label, Pill, QtyPill, Row, SearchBox, Segmented, Sheet, cx } from '../ui'

type StockFilter = 'all' | 'in' | 'low' | 'out'
const PAGE = 40

function useItemFilter() {
  const { d } = useStore()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [type, setType] = useState('')
  const list = searchItems(d.items, d.categories, q).filter((i) => (!cat || i.cat === cat) && (!type || i.type === type))
  const filters = (
    <>
      <SearchBox value={q} onChange={setQ} placeholder="Search phone model or item, e.g. note 13" />
      <CategoryFilter cats={d.categories} cat={cat} type={type} onChange={(c, t) => { setCat(c); setType(t) }} />
    </>
  )
  return { q, setQ, list, filters }
}

// Stock list used by worker and owner. `extra` adds actions under a row.
export function StockBrowser({ extra, onRow, initialFilter = 'all' }: { extra?: (it: Item) => ReactNode; onRow?: (it: Item) => void; initialFilter?: StockFilter }) {
  const { d } = useStore()
  const { q, setQ, list, filters } = useItemFilter()
  const [st, setSt] = useState<StockFilter>(initialFilter)
  const [limit, setLimit] = useState(PAGE)
  const shown = st === 'all' ? list : list.filter((i) => stockState(i) === st)
  return (
    <div>
      <div className="space-y-2.5">
        {filters}
        {!q && (
          <ChipRow>
            <span className="flex items-center text-[13px] text-muted">Recent:</span>
            {['Note 13', 'iPhone 15', 'A15', 'Type-C', 'folder'].map((r) => <Chip key={r} onClick={() => setQ(r)}>{r}</Chip>)}
          </ChipRow>
        )}
        <Segmented value={st} onChange={setSt} options={[{ value: 'all', label: 'All' }, { value: 'in', label: 'In stock' }, { value: 'low', label: 'Low' }, { value: 'out', label: 'Out' }]} />
      </div>
      <div className="mb-2 mt-3"><Label>{shown.length} items</Label></div>
      {shown.length ? (
        <Card>
          {shown.slice(0, limit).map((it) => (
            <Row key={it.id} onClick={onRow && (() => onRow(it))} title={it.name}
              sub={<>{typeName(d.categories, it)} · {it.loc}{it.codes && <> · codes {it.codes.map((c) => c.code).join(', ')}</>}</>}
              right={<QtyPill item={it} />}>
              {extra?.(it)}
            </Row>
          ))}
        </Card>
      ) : <Empty text="Nothing matches. Try another model or clear the filters." />}
      {shown.length > limit && <Btn block className="mt-3" onClick={() => setLimit(limit + PAGE)}>Show more ({shown.length - limit})</Btn>}
    </div>
  )
}

// Pick an item (and its quality, for coded items). Out-of-stock items can't be picked unless `allowOut`.
export function ItemPickerSheet({ onClose, onPick, allowOut, title = 'Pick item' }: { onClose: () => void; onPick: (it: Item, code?: string) => void; allowOut?: boolean; title?: string }) {
  const { d } = useStore()
  const { list, filters } = useItemFilter()
  const [codeFor, setCodeFor] = useState<Item | null>(null)
  const pick = (it: Item, code?: string) => { onPick(it, code); onClose() }
  return (
    <Sheet onClose={onClose} title={codeFor ? 'Pick quality' : title} onBack={codeFor ? () => setCodeFor(null) : undefined}>
      {codeFor ? (
        <Card>
          {codeFor.codes!.map((c) => {
            const out = (c.qty ?? 1) <= 0 && !allowOut
            return <Row key={c.code} title={<><b className="num">{c.code}</b> · {c.label}</>} sub={codeFor.name}
              right={c.qty != null && (c.qty > 0 ? <Pill tone={c.qty <= 1 ? 'warn' : 'ok'}>{c.qty} left</Pill> : <Pill tone="bad">Out</Pill>)}
              onClick={out ? undefined : () => pick(codeFor, c.code)} />
          })}
        </Card>
      ) : (
        <>
          <div className="sticky top-0 z-10 space-y-2 bg-card pb-2">{filters}</div>
          <Card>
            {list.slice(0, 60).map((it) => {
              const out = it.qty <= 0 && !allowOut
              return <Row key={it.id} title={<span className={cx(out && 'text-muted')}>{it.name}</span>}
                sub={<>{typeName(d.categories, it)} · {it.loc} · {it.codes ? `${it.codes.length} qualities` : `₹${it.price}`}</>}
                right={<QtyPill item={it} />}
                onClick={out ? undefined : () => (it.codes ? setCodeFor(it) : pick(it))} />
            })}
            {!list.length && <div className="p-4 text-muted">Nothing found.</div>}
          </Card>
        </>
      )}
    </Sheet>
  )
}
