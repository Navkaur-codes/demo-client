import { LogOut } from 'lucide-react'
import { totals, useStore } from '../../store'
import { Btn, Card, Empty, Label, Section, StatTile } from '../../ui'
import { SaleLineRow } from '../../components/sales'
import { dateLong, dayKey, rupees } from '../../format'

export default function MyDay() {
  const { d, session, logout } = useStore()
  const today = dayKey(new Date())
  const mine = d.sales.filter((s) => s.worker === session!.name && dayKey(s.ts) === today).sort((a, b) => b.ts.localeCompare(a.ts))
  const t = totals(mine)
  return (
    <div>
      <div className="mb-3"><Label>{session!.name} · {dateLong(new Date())}</Label></div>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Bills today" value={t.bills} money={false} sub={`${t.items} items`} />
        <StatTile label="Total sold" value={t.sales} />
      </div>
      <Card className="mt-3 grid grid-cols-3 gap-2 p-3 text-center">
        {(['cash', 'upi', 'udhar'] as const).map((k) => <div key={k}><Label>{k === 'upi' ? 'UPI' : k[0].toUpperCase() + k.slice(1)}</Label><div className="font-semibold num">{rupees(t[k])}</div></div>)}
      </Card>
      <Section title="My sales today">
        {mine.length ? <Card>{mine.flatMap((s) => s.lines.map((l, i) => <SaleLineRow key={s.id + i} s={s} l={l} />))}</Card> : <Empty text="No sales yet today." />}
      </Section>
      <Btn block className="mt-6" onClick={logout}><LogOut size={18} />Log out</Btn>
    </div>
  )
}
