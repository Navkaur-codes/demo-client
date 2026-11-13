import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { useStore } from '../../store'
import type { Item } from '../../types'
import { Btn, Pill, Sheet, cx } from '../../ui'

// Demo: stands in for a parsed .xlsx. One row has a bad qty on purpose.
const ROWS = [
  { name: 'Note 13 Pro 9D glass', category: 'Glass', type: '9D', fits: 'Redmi Note 13 Pro', location: 'Rack G2', qty: '25', cost: '28', min: '99', code: '' },
  { name: 'A35 silicone cover', category: 'Covers', type: 'Silicone', fits: 'Samsung A35', location: 'Box C12', qty: '8', cost: '75', min: '199', code: '' },
  { name: 'Type-C to Type-C 1m', category: 'Cables', type: 'Type-C to Type-C', fits: 'All Type-C', location: 'Drawer 1', qty: '30', cost: '52', min: '149', code: '' },
  { name: 'iPhone 14 folder', category: 'Repair parts', type: 'Folder / Display', fits: 'iPhone 14', location: 'Repair drawer 1', qty: '2', cost: '2900', min: '3600', code: 'HA' },
  { name: 'iPhone 14 folder', category: 'Repair parts', type: 'Folder / Display', fits: 'iPhone 14', location: 'Repair drawer 1', qty: '1', cost: '4400', min: '5200', code: 'HB' },
  { name: 'Neckband pro', category: 'Audio', type: 'Neckband', fits: 'All', location: 'Rack E2', qty: 'ten', cost: '450', min: '899', code: '' },
  { name: '64 GB memory card', category: 'Memory', type: 'Memory card', fits: 'All', location: 'Counter box', qty: '12', cost: '320', min: '499', code: '' },
  { name: 'Car charger PD', category: 'Chargers', type: 'Car charger', fits: 'All', location: 'Rack H2', qty: '6', cost: '200', min: '449', code: '' },
]
type ImportRow = (typeof ROWS)[number]
const problem = (r: ImportRow) => (isNaN(Number(r.qty)) ? `qty “${r.qty}” is not a number` : '')
const good = ROWS.filter((r) => !problem(r))

export function ImportSheet({ onClose }: { onClose: () => void }) {
  const { d, set, toast, log } = useStore()
  const [loaded, setLoaded] = useState(false)
  const doImport = () => {
    // Rows with the same name and a code become one item with several qualities.
    const byName = new Map<string, Item>()
    for (const r of good) {
      const cat = d.categories.find((c) => c.name === r.category)!
      const it = byName.get(r.name) ?? { id: `i${Date.now()}-${byName.size}`, name: r.name, cat: cat.id, type: cat.types.find((t) => t.name === r.type)?.id ?? '', fits: [r.fits], loc: r.location, qty: 0, lowAt: d.settings.defaultLowAt, price: Math.round(Number(r.min) * 1.3 / 10) * 10 }
      if (r.code) it.codes = [...(it.codes ?? []), { code: r.code, label: `Folder – ${r.code}`, cost: Number(r.cost), min: Number(r.min), qty: Number(r.qty) }]
      else { it.cost = Number(r.cost); it.min = Number(r.min) }
      it.qty += Number(r.qty)
      byName.set(r.name, it)
    }
    set((x) => ({ ...x, items: [...byName.values(), ...x.items] }))
    log(`Imported ${good.length} rows from Excel`, 'stock')
    toast(`Imported ${good.length} rows · ${ROWS.length - good.length} skipped`)
    onClose()
  }
  return (
    <Sheet onClose={onClose} title="Import from Excel" wide footer={loaded && <Btn variant="primary" block onClick={doImport}>Import {good.length} good rows</Btn>}>
      {!loaded ? (
        <div className="space-y-3">
          <p className="text-muted">Pick an .xlsx or .csv with columns: name, category, type, fits, location, qty, cost, min, code (blank code = simple item).</p>
          <Btn block onClick={() => setLoaded(true)}><FileSpreadsheet size={18} />Use sample file · stock-nov.xlsx</Btn>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex gap-2"><Pill tone="ok">{good.length} ready</Pill><Pill tone="bad">{ROWS.length - good.length} needs fixing</Pill></div>
          <div className="overflow-x-auto rounded-card border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-page text-left text-[13px] text-muted"><tr>{['Name', 'Category › type', 'Fits', 'Location', 'Qty', 'Cost', 'Min', 'Code'].map((h) => <th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {ROWS.map((r, i) => (
                  <tr key={i} className={cx('border-t border-line', problem(r) && 'bg-badsoft')}>
                    <td className="px-2.5 py-2">{r.name}{problem(r) && <div className="text-xs font-medium text-bad">{problem(r)}</div>}</td>
                    <td className="px-2.5 py-2">{r.category} › {r.type}</td><td className="px-2.5 py-2">{r.fits}</td><td className="px-2.5 py-2">{r.location}</td>
                    <td className="px-2.5 py-2 num">{r.qty}</td><td className="px-2.5 py-2 num">{r.cost}</td><td className="px-2.5 py-2 num">{r.min}</td><td className="px-2.5 py-2 num">{r.code || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] text-muted">The red row is skipped. Fix it in the sheet and import again.</p>
        </div>
      )}
    </Sheet>
  )
}
