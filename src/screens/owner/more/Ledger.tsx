import { useState } from 'react'
import { custName, saleTotal, useStore } from '../../../store'
import { Btn, Card, Chip, ChipRow, Field, Money, MoneyInput, Pill, Row, Section, Sheet, cx, type Tone } from '../../../ui'
import { addDays, dateShort, dayKey, rupees, time } from '../../../format'

// Money in is positive, money out (expenses) negative.
interface Entry { ts: string; kind: string; tone: Tone; text: string; amt: number }

export function Ledger() {
  const { d, set, toast } = useStore()
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState('')
  const [amt, setAmt] = useState('')
  const from = addDays(new Date(), -6).toISOString()
  const entries: Entry[] = [
    ...d.sales.map((s): Entry => ({ ts: s.ts, kind: s.pay === 'udhar' ? 'Udhar sale' : 'Sale', tone: s.pay === 'udhar' ? 'bad' : 'neutral', text: `${s.lines.map((l) => l.name).join(' + ')} · ${s.worker} · ${custName(d.customers, s.customerId)}`, amt: saleTotal(s) })),
    ...d.expenses.map((e): Entry => ({ ts: e.ts, kind: 'Expense', tone: 'warn', text: e.label, amt: -e.amount })),
    ...d.udhar.flatMap((u) => u.payments.map((p): Entry => ({ ts: p.ts, kind: 'Udhar paid', tone: 'ok', text: `${custName(d.customers, u.customerId)} · ${p.by}`, amt: p.amt }))),
    ...d.preorders.filter((p) => p.advance > 0).map((p): Entry => ({ ts: p.createdAt, kind: 'Advance', tone: 'accent', text: `${p.item} · ${custName(d.customers, p.customerId)}`, amt: p.advance })),
  ].filter((e) => e.ts >= from).sort((a, b) => b.ts.localeCompare(a.ts))
  const days = [...new Set(entries.map((e) => dayKey(e.ts)))]
  const save = () => {
    set((x) => ({ ...x, expenses: [...x.expenses, { id: `e${Date.now()}`, ts: new Date().toISOString(), label: label.trim(), amount: Number(amt) }] }))
    toast(`Expense saved · ${rupees(Number(amt))}`)
    setLabel(''); setAmt(''); setAdding(false)
  }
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
      {adding && (
        <Sheet onClose={() => setAdding(false)} title="Add expense" footer={<Btn variant="primary" block disabled={!label.trim() || !Number(amt)} onClick={save}>Save expense</Btn>}>
          <div className="space-y-4">
            <Field label="What for"><input className="inp" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Tea, courier, rent" /></Field>
            <ChipRow>{['Tea & snacks', 'Courier', 'Shop rent', 'Electricity bill', 'Packing bags'].map((x) => <Chip key={x} active={label === x} onClick={() => setLabel(x)}>{x}</Chip>)}</ChipRow>
            <Field label="Amount"><MoneyInput value={amt} onChange={setAmt} /></Field>
          </div>
        </Sheet>
      )}
    </div>
  )
}
