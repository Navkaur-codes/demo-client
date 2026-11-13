import { useState } from 'react'
import type { Item } from '../../types'
import { Btn } from '../../ui'
import { StockBrowser } from '../../components/stock'
import { AddReorderSheet } from '../../components/reorder'
import { NewPreorderSheet } from '../../components/preorders'

export default function WorkerStock() {
  const [sheet, setSheet] = useState<{ kind: 'reorder' | 'pre'; item: Item } | null>(null)
  return (
    <>
      <StockBrowser extra={(item) => item.qty <= 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Btn size="sm" onClick={() => setSheet({ kind: 'reorder', item })}>Add to reorder</Btn>
          <Btn size="sm" variant="soft" onClick={() => setSheet({ kind: 'pre', item })}>Pre-order</Btn>
        </div>
      )} />
      {sheet?.kind === 'reorder' && <AddReorderSheet item={sheet.item} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'pre' && <NewPreorderSheet item={sheet.item} onClose={() => setSheet(null)} />}
    </>
  )
}
