import { useState } from 'react'
import { LogOut, Plus } from 'lucide-react'
import { totals, useStore } from '../../store'
import { Btn, Card, Empty, Label, Money, Row, Section, StatTile } from '../../ui'
import { SaleLineRow } from '../../components/sales'
import { ExpenseSheet } from '../../components/expenses'
import { dateLong, dayKey, rupees, time } from '../../format'

export default function MyDay() {
  const { d, session, logout } = useStore()
  const [adding, setAdding] = useState(false)
  const today = dayKey(new Date())
  const mine = d.sales.filter((s) => s.worker === session!.name && dayKey(s.ts) === today).sort((a, b) => b.ts.localeCompare(a.ts))
  const expenses = d.expenses.filter((e) => e.by === session!.name && dayKey(e.ts) === today)
  const t = totals(mine)
  return (
    <div>
      <div className="mb-3"><Label>{session!.name} · {dateLong(new Date())}</Label></div>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Bills today" value={t.bills} money={false} sub={`${t.items} items`} />
        <StatTile label="Total billed" value={t.sales} />
      </div>
      <Card className="mt-3 grid grid-cols-3 gap-2 p-3 text-center">
        {(['cash', 'upi', 'udhar'] as const).map((k) => <div key={k}><Label>{k === 'upi' ? 'UPI' : k[0].toUpperCase() + k.slice(1)}</Label><div className="font-semibold num">{rupees(t[k])}</div></div>)}
      </Card>
      <Section title="My bills today">
        {mine.length ? <Card>{mine.flatMap((s) => s.lines.map((l, i) => <SaleLineRow key={s.id + i} s={s} l={l} />))}</Card> : <Empty text="No bills yet today." />}
      </Section>
      <Section title="My expenses today" right={<Btn size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus size={16} />Add expense</Btn>}>
        {expenses.length
          ? <Card>{expenses.map((e) => <Row key={e.id} title={e.label} sub={<span className="num">{time(e.ts)}</span>} right={<Money v={e.amount} className="font-semibold" />} />)}</Card>
          : <Empty text="No expenses added today." />}
      </Section>
      <Btn block className="mt-6" onClick={logout}><LogOut size={18} />Log out</Btn>
      {adding && <ExpenseSheet onClose={() => setAdding(false)} />}
    </div>
  )
}
