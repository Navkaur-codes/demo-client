import { useState } from 'react'
import { custName, saleTotal, useStore } from '../../../store'
import type { Sale } from '../../../types'
import { Btn, Card, Money, Pill, Row, Section, cx, type Tone } from '../../../ui'
import { ExpenseSheet } from '../../../components/expenses'
import { KIND_LABEL } from '../../../components/sales'
import { addDays, dateShort, dayKey, rupees, time } from '../../../format'

// Money in is positive, money out (expenses) negative.
interface Entry { ts: string; kind: string; tone: Tone; text: string; amt: number }

// "Sale", "Repair", "On-spot", or "Bill" when one bill mixes them.
const billKind = (s: Sale) => {
  const kinds = new Set(s.lines.map((l) => l.kind))
  return kinds.size > 1 ? 'Bill' : kinds.has('stock') ? 'Sale' : KIND_LABEL[s.lines[0].kind]
}

export function Ledger() {
  const { d } = useStore()
  const [adding, setAdding] = useState(false)
  const from = addDays(new Date(), -6).toISOString()
  const entries: Entry[] = [
    ...d.sales.map((s): Entry => ({ ts: s.ts, kind: s.pay === 'udhar' ? `${billKind(s)} · udhar` : billKind(s), tone: s.pay === 'udhar' ? 'bad' : 'neutral', text: `${s.lines.map((l) => l.name).join(' + ')}${s.advance ? ' · balance after advance' : ''} · ${s.worker} · ${custName(d.customers, s.customerId)}`, amt: saleTotal(s) - (s.advance ?? 0) })),
    ...d.expenses.map((e): Entry => ({ ts: e.ts, kind: 'Expense', tone: 'warn', text: `${e.label} · ${e.by}`, amt: -e.amount })),
    ...d.udhar.flatMap((u) => u.payments.map((p): Entry => ({ ts: p.ts, kind: 'Udhar paid', tone: 'ok', text: `${custName(d.customers, u.customerId)} · ${p.by}`, amt: p.amt }))),
    ...d.preorders.filter((p) => p.advance > 0).map((p): Entry => ({ ts: p.createdAt, kind: 'Advance', tone: 'accent', text: `${p.item} · ${custName(d.customers, p.customerId)}`, amt: p.advance })),
  ].filter((e) => e.ts >= from).sort((a, b) => b.ts.localeCompare(a.ts))
  const days = [...new Set(entries.map((e) => dayKey(e.ts)))]
  return (
    <div>
      <Btn variant="primary" block onClick={() => setAdding(true)}>Add expense</Btn>
      {days.map((k) => {
        const es = entries.filter((e) => dayKey(e.ts) === k)
        const moneyIn = es.filter((e) => e.amt > 0).reduce((a, e) => a + e.amt, 0)
        const moneyOut = -es.filter((e) => e.amt < 0).reduce((a, e) => a + e.amt, 0)
        return (
          <Section key={k} title={`${dateShort(k)} · in ${rupees(moneyIn)} · out ${rupees(moneyOut)}`}>
            <Card>{es.map((e, i) => <Row key={i} title={e.text} sub={<span className="num">{time(e.ts)}</span>} right={<div className="flex flex-col items-end gap-1"><Money v={e.amt} className={cx('font-semibold', e.amt < 0 && 'text-bad')} /><Pill tone={e.tone}>{e.kind}</Pill></div>} />)}</Card>
          </Section>
        )
      })}
      {adding && <ExpenseSheet onClose={() => setAdding(false)} />}
    </div>
  )
}
