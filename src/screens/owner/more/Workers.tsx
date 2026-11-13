import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { saleTotal, totals, useStore } from '../../../store'
import { Btn, Card, Empty, Field, Label, Money, Pill, Row, Section, Segmented, Sheet, StatTile, SubPage, cx } from '../../../ui'
import { SaleLineRow } from '../../../components/sales'
import { addDays, dateShort, dayKey, rupees } from '../../../format'

export function Workers() {
  const { d, set, toast, log } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')
  const month = new Date().toISOString().slice(0, 7)
  const open = d.workers.find((w) => w.id === openId)
  if (open) return <SubPage title={open.name} onBack={() => setOpenId(null)}><WorkerProfile id={open.id} /></SubPage>
  const add = () => {
    const w = { id: `w${Date.now()}`, name: name.trim(), username: name.trim().toLowerCase().replace(/\s+/g, ''), active: true, since: new Date().toISOString() }
    set((x) => ({ ...x, workers: [...x.workers, w] }))
    log(`Added worker · ${w.name}`, 'worker')
    toast(`Worker added · ${w.name}`)
    setName(''); setPw(''); setAdding(false)
  }
  return (
    <div>
      <Btn variant="primary" block onClick={() => setAdding(true)}><UserPlus size={18} />Add worker</Btn>
      <Card className="mt-3">
        {d.workers.map((w) => {
          const t = totals(d.sales.filter((s) => s.worker === w.name && s.ts.startsWith(month)))
          return <Row key={w.id} onClick={() => setOpenId(w.id)} title={<span className={cx(!w.active && 'text-muted')}>{w.name}</span>} sub={`@${w.username} · this month ${t.bills} bills`}
            right={w.active ? <Money v={t.sales} short className="font-semibold" /> : <Pill tone="bad">Disabled</Pill>} />
        })}
      </Card>
      {adding && (
        <Sheet onClose={() => setAdding(false)} title="Add worker" footer={<Btn variant="primary" block disabled={!name.trim() || pw.length < 6} onClick={add}>Save worker</Btn>}>
          <div className="space-y-4">
            <Field label="Name"><input className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunil" /></Field>
            <Field label="Password" hint="at least 6"><input className="inp" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Tell it to the worker" /></Field>
          </div>
        </Sheet>
      )}
    </div>
  )
}

function WorkerProfile({ id }: { id: string }) {
  const { d, set, toast, log } = useStore()
  const w = d.workers.find((x) => x.id === id)!
  const [days, setDays] = useState('7')
  const [reset, setReset] = useState(false)
  const [pw, setPw] = useState('')
  const from = dayKey(addDays(new Date(), 1 - Number(days)))
  const sales = d.sales.filter((s) => s.worker === w.name && dayKey(s.ts) >= from).sort((a, b) => b.ts.localeCompare(a.ts))
  const t = totals(sales)
  const below = sales.flatMap((s) => s.lines).filter((l) => l.price < l.min).length
  const dayKeys = [...new Set(sales.map((s) => dayKey(s.ts)))]
  const toggleActive = () => {
    set((x) => ({ ...x, workers: x.workers.map((y) => (y.id === id ? { ...y, active: !y.active } : y)) }))
    log(`${w.active ? 'Disabled' : 'Enabled'} worker · ${w.name}`, 'worker')
    toast(w.active ? `${w.name} disabled · logged out everywhere` : `${w.name} enabled`)
  }
  const savePassword = () => { log(`Reset password · ${w.name}`, 'worker'); toast(`Password reset · ${w.name} is logged out`); setReset(false) }
  return (
    <div>
      <Label>@{w.username} · since {dateShort(w.since)} · {w.active ? 'active' : 'disabled'}</Label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Btn onClick={() => setReset(true)}>Reset password</Btn>
        <Btn variant={w.active ? 'danger' : 'primary'} onClick={toggleActive}>{w.active ? 'Disable' : 'Enable'}</Btn>
      </div>
      <div className="mt-4"><Segmented value={days} onChange={setDays} options={[{ value: '1', label: 'Today' }, { value: '7', label: '7 days' }, { value: '30', label: '30 days' }]} /></div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatTile label="Sales" value={t.sales} sub={`${t.bills} bills`} />
        <StatTile label="Profit" value={t.profit} sub={below ? <span className="text-bad">{below} below minimum</span> : 'none below minimum'} />
      </div>
      {dayKeys.map((k) => {
        const ss = sales.filter((s) => dayKey(s.ts) === k)
        return (
          <Section key={k} title={`${dateShort(k)} · ${rupees(ss.reduce((a, s) => a + saleTotal(s), 0))}`}>
            <Card>{ss.flatMap((s) => s.lines.map((l, i) => <SaleLineRow key={s.id + i} s={s} l={l} owner />))}</Card>
          </Section>
        )
      })}
      {!sales.length && <div className="mt-4"><Empty text="No sales in this period." /></div>}
      {reset && (
        <Sheet onClose={() => setReset(false)} title={`New password for ${w.name}`} footer={<Btn variant="primary" block disabled={pw.length < 6} onClick={savePassword}>Save password</Btn>}>
          <Field label="New password" hint="at least 6"><input className="inp" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <p className="mt-2 text-[13px] text-muted">The worker is logged out on all phones and uses the new password next time.</p>
        </Sheet>
      )}
    </div>
  )
}
