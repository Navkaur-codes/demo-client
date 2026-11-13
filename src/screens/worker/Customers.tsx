import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { customerUdhar, matchesCustomer, udharBalance, useStore } from '../../store'
import { Btn, Card, Pill, Row, SearchBox, Segmented } from '../../ui'
import { NewCustomerSheet } from '../../components/customers'
import { UdharList } from '../../components/udhar'
import { rupees } from '../../format'

export default function WorkerCustomers() {
  const { d } = useStore()
  const [seg, setSeg] = useState<'all' | 'udhar'>('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const udharCount = d.udhar.filter((u) => udharBalance(u) > 0).length
  const list = d.customers.filter((c) => matchesCustomer(c, q)).slice(0, 60)
  return (
    <div>
      <Segmented value={seg} onChange={setSeg} options={[{ value: 'all', label: 'All' }, { value: 'udhar', label: `Udhar (${udharCount})` }]} />
      <div className="mt-4">
        {seg === 'udhar' ? <UdharList /> : (
          <>
            <div className="flex gap-2">
              <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Name or number" /></div>
              <Btn variant="primary" aria-label="Add customer" onClick={() => setAdding(true)}><UserPlus size={18} /></Btn>
            </div>
            <Card className="mt-3">
              {list.map((c) => {
                const bal = customerUdhar(d, c.id)
                return <Row key={c.id} title={c.name} sub={<span className="num">+91 {c.phone}</span>} right={bal > 0 && <Pill tone="bad">Udhar {rupees(bal)}</Pill>} />
              })}
              {!list.length && <div className="p-4 text-muted">No one found.</div>}
            </Card>
          </>
        )}
      </div>
      {adding && <NewCustomerSheet onClose={() => setAdding(false)} onSaved={() => setAdding(false)} />}
    </div>
  )
}
