import { custName, saleTotal, stockState, totals, udharBalance, useStore } from '../../store'
import { Btn, Card, Empty, Label, Money, QtyPill, Row, Section, StatTile, cx } from '../../ui'
import { addDays, dateShort, dayKey, pct, time } from '../../format'
import type { Nav } from '../../App'

const SPLIT = [['cash', 'Cash', 'bg-accent'], ['upi', 'UPI', 'bg-muted'], ['udhar', 'Udhar', 'bg-bad']] as const

export default function Today({ nav }: { nav: Nav }) {
  const { d, set, session, toast } = useStore()
  const now = new Date()
  const tk = dayKey(now), yk = dayKey(addDays(now, -1))
  const today = d.sales.filter((s) => dayKey(s.ts) === tk).sort((a, b) => b.ts.localeCompare(a.ts))
  const minuteOf = (iso: string) => { const t = new Date(iso); return t.getHours() * 60 + t.getMinutes() }
  // Compare with yesterday up to the same time of day (or the latest sale, when sample sales run ahead of the clock).
  const upTo = Math.max(minuteOf(now.toISOString()), ...today.map((s) => minuteOf(s.ts)))
  const t = totals(today)
  const y = totals(d.sales.filter((s) => dayKey(s.ts) === yk && minuteOf(s.ts) <= upTo))
  const exp = (k: string) => d.expenses.filter((e) => dayKey(e.ts) === k).reduce((a, e) => a + e.amount, 0)
  const wentOut = d.items.filter((i) => i.qty === 0 && i.outAt && dayKey(i.outAt) === tk)
  const low = d.items.filter((i) => stockState(i) === 'low')
  const udhar = d.udhar.filter((u) => udharBalance(u) > 0)
  const reorder = (id: string, name: string) => {
    set((x) => ({ ...x, reorders: [{ id: `r${Date.now()}`, itemId: id, text: name, qty: 10, by: session!.name, ts: new Date().toISOString() }, ...x.reorders] }))
    toast(`Added to reorder · ${name}`)
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Sales" value={t.sales} prev={y.sales} sub="vs this time yesterday" />
        <StatTile label="Profit" value={t.profit} prev={y.profit} sub="vs yesterday" />
        <StatTile label="Net profit" value={t.profit - exp(tk)} prev={y.profit - exp(yk)} sub="after expenses" />
        <StatTile label="Bills" value={t.bills} prev={y.bills} money={false} sub="vs yesterday" />
      </div>
      <Card className="mt-3 p-4">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-page">
          {SPLIT.map(([k, , c]) => <span key={k} className={c} style={{ width: `${(t[k] / (t.sales || 1)) * 100}%` }} />)}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {SPLIT.map(([k, label, c]) => {
            const ch = pct(t[k], y[k])
            return (
              <div key={k}>
                <Label><span className={cx('mr-1.5 inline-block h-2 w-2 rounded-full', c)} />{label}</Label>
                <Money v={t[k]} className="font-semibold" />
                <div className={cx('text-xs num', ch >= 0 ? 'text-ok' : 'text-bad')}>{ch >= 0 ? '▲' : '▼'} {Math.abs(ch)}%</div>
              </div>
            )
          })}
        </div>
      </Card>

      <Section title="Live sales">
        {today.length ? (
          <Card>
            {today.slice(0, 12).map((s) => (
              <Row key={s.id} title={s.lines.map((l) => l.name + (l.code ? ` (${l.code})` : '') + (l.qty > 1 ? ` ×${l.qty}` : '')).join(' + ')}
                sub={<span className="num">{time(s.ts)} · {s.worker} · {custName(d.customers, s.customerId)} · {s.pay.toUpperCase()}</span>}
                right={<Money v={saleTotal(s)} className="font-semibold" />} />
            ))}
          </Card>
        ) : <Empty text="No sales yet today." />}
      </Section>

      <Section title={`Went out of stock today (${wentOut.length})`}>
        {wentOut.length ? (
          <Card>{wentOut.map((i) => <Row key={i.id} title={i.name} sub={`${i.loc} · sold out at ${time(i.outAt!)}`} right={<Btn size="sm" onClick={() => reorder(i.id, i.name)}>Reorder</Btn>} />)}</Card>
        ) : <Empty text="Nothing ran out today." />}
      </Section>

      <Section title={`Low stock (${low.length})`} right={<Btn size="sm" variant="ghost" onClick={() => nav('ostock', 'low')}>See all</Btn>}>
        <Card>{low.slice(0, 5).map((i) => <Row key={i.id} title={i.name} sub={`${i.loc} · alert at ${i.lowAt}`} right={<QtyPill item={i} />} />)}</Card>
      </Section>

      <Section title={`Udhar due (${udhar.length})`} right={<Btn size="sm" variant="ghost" onClick={() => nav('ocustomers')}>Open</Btn>}>
        <Card>{udhar.map((u) => <Row key={u.id} title={custName(d.customers, u.customerId)} sub={`${u.note} · since ${dateShort(u.createdAt)}`} right={<Money v={udharBalance(u)} className="font-semibold text-bad" />} />)}</Card>
      </Section>
    </div>
  )
}
