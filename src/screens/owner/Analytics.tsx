import { useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { catName, custName, useStore } from '../../store'
import type { Item, LineKind, Sale, SaleLine } from '../../types'
import { Btn, Card, CategoryFilter, Empty, IconBtn, Label, Money, Row, Section, Segmented, StatTile, cx } from '../../ui'
import { KIND_LABEL, SaleLineRow } from '../../components/sales'
import { addDays, dateLong, dayKey, fromKey, monthKey, monthLabel, rupees, rupeesShort, time } from '../../format'

type Period = 'day' | 'month' | 'year'
interface L { s: Sale; l: SaleLine; it?: Item }
const value = (x: L) => x.l.price * x.l.qty
const profit = (x: L) => (x.l.price - x.l.cost) * x.l.qty
const sum = (ls: L[], f: (x: L) => number) => ls.reduce((a, x) => a + f(x), 0)
const groupSum = (ls: L[], key: (x: L) => string, f: (x: L) => number) => {
  const m = new Map<string, number>()
  for (const x of ls) m.set(key(x), (m.get(key(x)) ?? 0) + f(x))
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
function summary(ls: L[]) {
  const pay = (p: Sale['pay']) => sum(ls.filter((x) => x.s.pay === p), value)
  return { sales: sum(ls, value), profit: sum(ls, profit), bills: new Set(ls.map((x) => x.s.id)).size, cash: pay('cash'), upi: pay('upi'), udhar: pay('udhar') }
}

// The period being viewed, the one before it (same span so far, for a running month/year) and its chart buckets.
function periodOf(tab: Period, day: string, month: string, year: number) {
  const now = new Date()
  if (tab === 'day') {
    const prevKey = dayKey(addDays(fromKey(day), -1))
    return { label: dateLong(fromKey(day)), cmp: 'vs day before', inCur: (ts: string) => dayKey(ts) === day, inPrev: (ts: string) => dayKey(ts) === prevKey,
      buckets: Array.from({ length: 12 }, (_, i) => ({ k: String(9 + i), label: `${(9 + i) % 12 || 12}${9 + i < 12 ? 'a' : 'p'}`, of: (ts: string) => String(new Date(ts).getHours()) })) }
  }
  if (tab === 'month') {
    const m = fromKey(month), prev = new Date(m.getFullYear(), m.getMonth() - 1, 1), prevKey = monthKey(prev)
    const running = month === monthKey(now)
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
    return { label: monthLabel(month), cmp: running ? `vs 1–${now.getDate()} last month` : 'vs last month',
      inCur: (ts: string) => monthKey(ts) === month, inPrev: (ts: string) => monthKey(ts) === prevKey && (!running || new Date(ts).getDate() <= now.getDate()),
      buckets: Array.from({ length: days }, (_, i) => ({ k: `${month}-${String(i + 1).padStart(2, '0')}`, label: String(i + 1), of: dayKey })) }
  }
  const running = year === now.getFullYear()
  const sameSpan = (ts: string) => { const t = new Date(ts); t.setFullYear(year); return !running || t <= now }
  return { label: String(year), cmp: running ? 'vs same part of last year' : 'vs last year',
    inCur: (ts: string) => new Date(ts).getFullYear() === year, inPrev: (ts: string) => new Date(ts).getFullYear() === year - 1 && sameSpan(ts),
    buckets: Array.from({ length: 12 }, (_, i) => ({ k: `${year}-${String(i + 1).padStart(2, '0')}`, label: new Date(year, i, 1).toLocaleDateString('en-IN', { month: 'narrow' }), of: monthKey })) }
}

export default function Analytics() {
  const { d, hide } = useStore()
  const [tab, setTab] = useState<Period>('day')
  const [day, setDay] = useState(dayKey(new Date()))
  const [month, setMonth] = useState(monthKey(new Date()))
  const [year, setYear] = useState(new Date().getFullYear())
  const [cat, setCat] = useState('')

  const items = new Map(d.items.map((i) => [i.id, i]))
  // A category filter only matches stock lines; repair and on-spot lines have no category.
  const lines: L[] = d.sales.flatMap((s) => s.lines.map((l) => ({ s, l, it: l.itemId ? items.get(l.itemId) : undefined })))
    .filter((x) => !cat || x.it?.cat === cat)
  const p = periodOf(tab, day, month, year)
  const cur = lines.filter((x) => p.inCur(x.s.ts))
  const a = summary(cur), b = summary(lines.filter((x) => p.inPrev(x.s.ts)))
  // Expenses aren't split by category, so they're left out when a category filter is on.
  const expenses = (inP: (ts: string) => boolean) => (cat ? 0 : d.expenses.filter((e) => inP(e.ts)).reduce((s, e) => s + e.amount, 0))
  const exp = expenses(p.inCur), prevExp = expenses(p.inPrev)
  const chart = p.buckets.map((bk) => ({ ...bk, v: sum(cur.filter((x) => bk.of(x.s.ts) === bk.k), value) }))

  const step = (n: number) => {
    if (tab === 'day') setDay(dayKey(addDays(fromKey(day), n)))
    else if (tab === 'month') { const m = fromKey(month); setMonth(monthKey(new Date(m.getFullYear(), m.getMonth() + n, 1))) }
    else setYear(year + n)
  }
  const atLatest = tab === 'day' ? day >= dayKey(new Date()) : tab === 'month' ? month >= monthKey(new Date()) : year >= new Date().getFullYear()
  const openBucket = (k: string) => { if (tab === 'month') { setDay(k); setTab('day') } else if (tab === 'year') { setMonth(k); setTab('month') } }

  const top = groupSum(cur, (x) => x.l.name + (x.l.code ? ` (${x.l.code})` : ''), value).slice(0, 6)
  const byCat = groupSum(cur, (x) => (x.it ? catName(d.categories, x.it.cat) : KIND_LABEL[x.l.kind]), value)
  const byKind = (['stock', 'repair', 'spot', 'preorder'] as LineKind[]).map((k) => { const ls = cur.filter((x) => x.l.kind === k); return { k, sales: sum(ls, value), profit: sum(ls, profit) } })
  const repairLines = cur.filter((x) => x.l.kind === 'repair')
  const repairCodes = [...new Set(repairLines.map((x) => x.l.code!))].map((code) => {
    const ls = repairLines.filter((x) => x.l.code === code)
    return { code, name: ls[0].l.name, count: sum(ls, (x) => x.l.qty), sales: sum(ls, value), profit: sum(ls, profit) }
  }).sort((x, y) => y.sales - x.sales)

  const exportCsv = () => {
    const rows = [['date', 'time', 'type', 'item', 'code', 'qty', 'price', 'profit', 'worker', 'customer', 'payment'],
      ...cur.map((x) => [dayKey(x.s.ts), time(x.s.ts), KIND_LABEL[x.l.kind], x.l.name, x.l.code ?? '', x.l.qty, x.l.price, profit(x), x.s.worker, custName(d.customers, x.s.customerId), x.s.pay])]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }))
    const el = document.createElement('a'); el.href = url; el.download = `sales-${p.label.replace(/\W+/g, '-')}.csv`; el.click(); URL.revokeObjectURL(url)
  }

  return (
    <div>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'day', label: 'Day' }, { value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]} />
      <div className="mt-3 flex items-center gap-1">
        <IconBtn label="Previous" onClick={() => step(-1)}><ChevronLeft size={22} /></IconBtn>
        <div className="flex-1 text-center font-semibold">
          {tab === 'day' && <input type="date" aria-label="Pick date" className="inp text-center" value={day} max={dayKey(new Date())} onChange={(e) => e.target.value && setDay(e.target.value)} />}
          {tab === 'month' && <input type="month" aria-label="Pick month" className="inp text-center" value={month} max={monthKey(new Date())} onChange={(e) => e.target.value && setMonth(e.target.value)} />}
          {tab === 'year' && p.label}
        </div>
        <IconBtn label="Next" onClick={() => !atLatest && step(1)}><ChevronRight size={22} className={cx(atLatest && 'opacity-30')} /></IconBtn>
      </div>
      <div className="mt-3"><CategoryFilter cats={d.categories} cat={cat} onChange={setCat} /></div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatTile label="Sales" value={a.sales} prev={b.sales} sub={p.cmp} />
        <StatTile label="Profit" value={a.profit} prev={b.profit} sub={p.cmp} />
        <StatTile label="Expenses" value={exp} sub={cat ? 'not split by category' : undefined} />
        <StatTile label="Net profit" value={a.profit - exp} prev={b.profit - prevExp} sub={p.cmp} tone={a.profit - exp < 0 ? 'bad' : undefined} />
      </div>
      <Card className="mt-3 grid grid-cols-4 gap-2 p-3 text-center">
        <div><Label>Bills</Label><div className="font-semibold num">{a.bills}</div></div>
        <div><Label>Cash</Label><Money v={a.cash} short className="font-semibold" /></div>
        <div><Label>UPI</Label><Money v={a.upi} short className="font-semibold" /></div>
        <div><Label>Udhar</Label><Money v={a.udhar} short className="font-semibold text-bad" /></div>
      </Card>
      {!cat && (
        <Card className="mt-3 grid grid-cols-2 gap-3 p-3 text-center">
          {byKind.map((k) => <div key={k.k}><Label>{KIND_LABEL[k.k]}</Label><Money v={k.sales} short className="font-semibold" /><div className="text-xs text-ok">profit <Money v={k.profit} short /></div></div>)}
        </Card>
      )}

      <Section title={tab === 'day' ? 'Sales by hour' : tab === 'month' ? 'Sales per day · tap a bar' : 'Sales per month · tap a bar'}>
        <Card className={cx('h-48 p-3', hide && 'hide-amt')}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'var(--line)' }} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={tab === 'month' ? 4 : 0} />
              <Tooltip cursor={{ fill: 'var(--accent-soft)' }} formatter={(v: number) => [rupees(v), 'Sales']}
                contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)' }} />
              <Bar dataKey="v" fill="var(--accent)" radius={[4, 4, 0, 0]} cursor={tab === 'day' ? undefined : 'pointer'} onClick={(e: { k?: string }) => e.k && openBucket(e.k)} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </Section>

      {tab === 'day' && <DayDetail cur={cur} day={day} showMoneyFlow={!cat} />}

      {!cat && (
        <Section title={`Repairs by code (${sum(repairLines, (x) => x.l.qty)})`}>
          {repairCodes.length ? (
            <Card>
              {repairCodes.map((r) => <Row key={r.code} title={<><b className="num">{r.code}</b> · {r.name}</>} sub={<>{r.count} done · profit <Money v={r.profit} /></>} right={<Money v={r.sales} className="font-semibold" />} />)}
              <Row title="All repairs" sub={<>profit <Money v={byKind[1].profit} /></>} right={<Money v={byKind[1].sales} className="font-semibold" />} />
            </Card>
          ) : <Empty text="No repairs in this period." />}
        </Section>
      )}

      <Section title="Top items">
        {top.length ? <Card>{top.map(([name, v]) => <Row key={name} title={name} right={<Money v={v} className="font-semibold" />} />)}</Card> : <Empty text="No sales in this period." />}
      </Section>

      <Section title="By category">
        <Card className={cx('space-y-2.5 p-4', hide && 'hide-amt')}>
          {byCat.map(([k, v]) => (
            <div key={k}>
              <div className="flex justify-between text-sm"><span>{k}</span><span className="num font-medium">{rupeesShort(v)}</span></div>
              <div className="mt-1 h-2 rounded-full bg-page"><div className="h-2 rounded-full bg-accent" style={{ width: `${(v / byCat[0][1]) * 100}%` }} /></div>
            </div>
          ))}
          {!byCat.length && <div className="text-muted">No sales.</div>}
        </Card>
      </Section>

      <Btn block className="mt-6" onClick={exportCsv}><Download size={18} />Export CSV</Btn>
    </div>
  )
}

function DayDetail({ cur, day, showMoneyFlow }: { cur: L[]; day: string; showMoneyFlow: boolean }) {
  const { d } = useStore()
  const list = [...cur].sort((a, b) => b.s.ts.localeCompare(a.s.ts))
  const exps = d.expenses.filter((e) => dayKey(e.ts) === day)
  const given = d.sales.filter((s) => dayKey(s.ts) === day && s.pay === 'udhar').reduce((a, s) => a + s.lines.reduce((x, l) => x + l.price * l.qty, 0), 0)
  const collected = d.udhar.flatMap((u) => u.payments).filter((p) => dayKey(p.ts) === day).reduce((a, p) => a + p.amt, 0)
  return (
    <>
      <Section title={`Everything sold (${list.length})`}>
        {list.length ? (
          <>
            <Card className="md:hidden">{list.map((x, i) => <SaleLineRow key={i} s={x.s} l={x.l} owner />)}</Card>
            <Card className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="text-left text-[13px] text-muted"><tr className="border-b border-line">{['Time', 'Item', 'Code', 'Qty', 'Sold at', 'Profit', 'Worker', 'Customer', 'Pay'].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {list.map((x, i) => (
                    <tr key={i} className={cx('border-b border-line last:border-0', x.l.price < x.l.min && 'bg-badsoft')}>
                      <td className="px-3 py-2.5 num">{time(x.s.ts)}</td><td className="px-3 py-2.5">{x.l.name}</td><td className="px-3 py-2.5 num">{x.l.code ?? '—'}</td>
                      <td className="px-3 py-2.5 num">{x.l.qty}</td><td className="px-3 py-2.5"><Money v={value(x)} /></td>
                      <td className="px-3 py-2.5"><Money v={profit(x)} className={profit(x) < 0 ? 'text-bad' : 'text-ok'} /></td>
                      <td className="px-3 py-2.5">{x.s.worker}</td><td className="px-3 py-2.5">{custName(d.customers, x.s.customerId)}</td><td className="px-3 py-2.5 uppercase">{x.s.pay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="mt-2 text-[13px] text-muted">Red rows were sold below the minimum price.</p>
          </>
        ) : <Empty text="Nothing sold on this day." />}
      </Section>
      {showMoneyFlow && (
        <div className="grid gap-x-3 md:grid-cols-2">
          <Section title="Expenses">
            <Card>{exps.length ? exps.map((e) => <Row key={e.id} title={e.label} right={<Money v={e.amount} className="font-semibold" />} />) : <div className="p-4 text-muted">No expenses.</div>}</Card>
          </Section>
          <Section title="Udhar">
            <Card>
              <Row title="Given" right={<Money v={given} className="font-semibold text-bad" />} />
              <Row title="Collected" right={<Money v={collected} className="font-semibold text-ok" />} />
            </Card>
          </Section>
        </div>
      )}
    </>
  )
}
