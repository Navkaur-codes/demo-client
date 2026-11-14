import { useEffect, useState } from 'react'
import { Delete, Info } from 'lucide-react'
import { useStore } from '../store'
import { Sheet, cx } from '../ui'
import { rupees } from '../format'

interface CostRow { code?: string; cost: number; min?: number }

// Owner only: cost shows as ₹ •••• until the cost PIN is entered, then hides itself again.
// `rows`: one row for a simple item or repair code, one per quality for a coded stock item.
export function CostReveal({ name, rows }: { name: string; rows: CostRow[] }) {
  const { d } = useStore()
  const [askPin, setAskPin] = useState(false)
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((v) => v - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return (
    <>
      {left > 0 ? (
        <button onClick={() => setLeft(0)} className="w-full rounded-xl border border-accent bg-accentsoft px-3 py-2 text-left text-sm">
          {rows.map((c) => (
            <div key={c.code ?? 'cost'} className="flex justify-between gap-2 num">
              <span>{c.code && <b>{c.code} </b>}Cost {rupees(c.cost)}</span>{c.min != null && <span>Min {rupees(c.min)}</span>}
            </div>
          ))}
          <div className="mt-1 text-xs text-muted">Hides in {left}s · tap to hide now</div>
        </button>
      ) : (
        <span className="inline-flex items-center gap-1 text-sm text-muted">
          Cost <span className="num tracking-wider">₹ ••••</span>
          <button aria-label={`Show cost of ${name}`} onClick={() => setAskPin(true)} className="flex h-12 w-12 items-center justify-center rounded-xl text-accent active:bg-accentsoft"><Info size={20} /></button>
        </span>
      )}
      {askPin && <PinSheet name={name} onClose={() => setAskPin(false)} onOk={() => { setAskPin(false); setLeft(d.settings.pinSeconds) }} />}
    </>
  )
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

function PinSheet({ onClose, onOk, name }: { onClose: () => void; onOk: () => void; name: string }) {
  const { d, log } = useStore()
  const [pin, setPin] = useState('')
  const [fails, setFails] = useState(0)
  const press = (k: string) => {
    if (fails >= 5) return
    const next = k === 'del' ? pin.slice(0, -1) : pin + k
    if (next.length < d.settings.pin.length) return setPin(next)
    if (next === d.settings.pin) { log(`Revealed cost · ${name}`, 'cost'); onOk(); return }
    setPin(''); setFails(fails + 1)
    log(`Wrong cost PIN (${fails + 1} of 5)`, 'pin', true)
  }
  return (
    <Sheet onClose={onClose} title="Cost PIN">
      <p className="text-center text-sm text-muted">Enter your cost PIN to see the cost of<br /><b className="text-ink">{name}</b></p>
      <div className="my-4 flex justify-center gap-3">
        {[...d.settings.pin].map((_, i) => <span key={i} className={cx('h-4 w-4 rounded-full border-2', i < pin.length ? 'border-accent bg-accent' : 'border-line')} />)}
      </div>
      <div className="h-5 text-center text-sm text-bad">{fails >= 5 ? 'Locked for 5 minutes' : fails > 0 && `Wrong PIN · ${5 - fails} tries left`}</div>
      <div className="mx-auto mt-2 grid max-w-xs grid-cols-3 gap-2">
        {KEYS.map((k, i) => k === '' ? <span key={i} /> : (
          <button key={i} aria-label={k === 'del' ? 'Delete' : k} onClick={() => press(k)} className="flex min-h-14 items-center justify-center rounded-xl border border-line bg-page text-xl font-semibold num active:bg-card">
            {k === 'del' ? <Delete size={22} /> : k}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-muted">Demo PIN: 1234</p>
    </Sheet>
  )
}
