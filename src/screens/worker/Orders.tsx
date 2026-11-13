import { useState } from 'react'
import { useStore } from '../../store'
import { Segmented } from '../../ui'
import { PreorderList } from '../../components/preorders'
import { ReorderList } from '../../components/reorder'

export default function Orders() {
  const { d } = useStore()
  const [seg, setSeg] = useState<'pre' | 're'>('pre')
  const open = d.preorders.filter((p) => p.status !== 'delivered').length
  return (
    <div>
      <Segmented value={seg} onChange={setSeg} options={[{ value: 'pre', label: `Pre-orders (${open})` }, { value: 're', label: `Reorder (${d.reorders.length})` }]} />
      <div className="mt-4">{seg === 'pre' ? <PreorderList /> : <ReorderList />}</div>
    </div>
  )
}
