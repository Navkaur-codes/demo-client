import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../store'
import type { Item, PriceCode } from '../../types'
import { Btn, Card, Chip, ChipRow, Field, MoneyInput, NumInput, Segmented, Sheet, cx } from '../../ui'
import { MODELS } from '../../sample'

interface CodeRow { code: string; label: string; cost: string; min: string; qty: string }
const blankCode = (code: string): CodeRow => ({ code, label: '', cost: '', min: '', qty: '' })

// Category and type are remembered for the next item, so entering 20 cables in a row is quick.
const last = { cat: 'cables', type: '' }

export function AddItemSheet({ onClose, initialName }: { onClose: () => void; initialName: string }) {
  const { d, set, toast, log } = useStore()
  const [cat, setCat] = useState(last.cat)
  const [type, setType] = useState(last.type)
  const [newType, setNewType] = useState<string | null>(null)
  const [name, setName] = useState(initialName)
  const [fits, setFits] = useState<string[]>([])
  const [loc, setLoc] = useState('')
  const [qty, setQty] = useState('')
  const [low, setLow] = useState(String(d.settings.defaultLowAt))
  const [price, setPrice] = useState('')
  const [mode, setMode] = useState<'simple' | 'codes'>('simple')
  const [cost, setCost] = useState('')
  const [min, setMin] = useState('')
  const [codes, setCodes] = useState<CodeRow[]>([blankCode('QA')])
  const [tried, setTried] = useState(false)

  const category = d.categories.find((x) => x.id === cat)!
  const usedCodes = new Set(d.items.flatMap((i) => i.codes?.map((c) => c.code) ?? []))
  const codesInvalid = codes.some((c) => !c.code || usedCodes.has(c.code) || !Number(c.cost))
  const setCodeField = (i: number, patch: Partial<CodeRow>) => setCodes(codes.map((c, k) => (k === i ? { ...c, ...patch } : c)))
  const nextCode = () => { const p = codes[0]?.code[0] ?? 'Q'; return p + ([...'ABCDEFGH'].find((ch) => !codes.some((c) => c.code === p + ch)) ?? '') }

  const addType = () => {
    const n = newType?.trim()
    if (!n) return
    const id = `t${Date.now()}`
    set((x) => ({ ...x, categories: x.categories.map((k) => (k.id === cat ? { ...k, types: [...k.types, { id, name: n }] } : k)) }))
    setType(id); setNewType(null)
  }
  const save = () => {
    setTried(true)
    if (!name.trim() || !Number(price) || (mode === 'simple' ? !Number(cost) : codesInvalid)) return
    const pcs: PriceCode[] | undefined = mode === 'codes' ? codes.map((c) => ({ code: c.code, label: c.label || c.code, cost: Number(c.cost), min: Number(c.min || c.cost), qty: c.qty ? Number(c.qty) : undefined })) : undefined
    const it: Item = {
      id: `i${Date.now()}`, name: name.trim(), cat, type, fits: fits.length ? fits : ['All'], loc: loc.trim() || '—', lowAt: Number(low), price: Number(price),
      qty: pcs ? pcs.reduce((a, c) => a + (c.qty ?? 0), 0) : Number(qty),
      ...(pcs ? { codes: pcs } : { cost: Number(cost), min: Number(min || cost) }),
    }
    set((x) => ({ ...x, items: [it, ...x.items] }))
    last.cat = cat; last.type = type
    log(`Added item · ${it.name} (${it.qty})`, 'stock')
    toast(`Item added · ${it.name}`)
    onClose()
  }

  return (
    <Sheet onClose={onClose} title="Add item" wide footer={<Btn variant="primary" block onClick={save}>Save item</Btn>}>
      <div className="space-y-4">
        <Field label="Category"><ChipRow>{d.categories.filter((k) => !k.hidden).map((k) => <Chip key={k.id} active={cat === k.id} onClick={() => { setCat(k.id); setType('') }}>{k.name}</Chip>)}</ChipRow></Field>
        <Field label="Type">
          <ChipRow>
            {category.types.filter((t) => !t.hidden).map((t) => <Chip key={t.id} active={type === t.id} onClick={() => setType(t.id)}>{t.name}</Chip>)}
            <Chip onClick={() => setNewType('')}>+ New type</Chip>
          </ChipRow>
          {newType !== null && <div className="mt-2 flex gap-2"><input className="inp flex-1" autoFocus value={newType} onChange={(e) => setNewType(e.target.value)} placeholder={`New type under ${category.name}`} /><Btn variant="primary" onClick={addType}>Add</Btn></div>}
        </Field>
        <Field label="Item name" error={tried && !name.trim() && 'Enter a name'}><input className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Type-C to Type-C 1m (60W)" /></Field>
        <Field label="Fits which phones" hint={fits.length ? `${fits.length} picked` : 'none picked = all'}>
          <ChipRow>{['All Type-C', ...MODELS].map((m) => <Chip key={m} active={fits.includes(m)} onClick={() => setFits(fits.includes(m) ? fits.filter((x) => x !== m) : [...fits, m])}>{m}</Chip>)}</ChipRow>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Location"><input className="inp" value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Rack G4" /></Field>
          <Field label="Suggested price" error={tried && !Number(price) && 'Enter price'}><MoneyInput value={price} onChange={setPrice} /></Field>
          {mode === 'simple' && <Field label="Qty"><NumInput value={qty} onChange={setQty} placeholder="0" /></Field>}
          <Field label="Low-stock alert at"><NumInput value={low} onChange={setLow} /></Field>
        </div>
        <Field label="Price setup"><Segmented value={mode} onChange={setMode} options={[{ value: 'simple', label: 'Simple' }, { value: 'codes', label: 'With codes' }]} /></Field>
        {mode === 'simple' ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cost price" error={tried && !Number(cost) && 'Enter cost'}><MoneyInput value={cost} onChange={setCost} /></Field>
            <Field label="Minimum price"><MoneyInput value={min} onChange={setMin} /></Field>
          </div>
        ) : (
          <div className="space-y-3">
            {codes.map((c, i) => (
              <Card key={i} className="p-3">
                <div className="grid grid-cols-[80px_1fr_44px] items-end gap-2">
                  <Field label="Code"><input className={cx('inp num uppercase', usedCodes.has(c.code) && 'border-bad')} value={c.code} maxLength={4} onChange={(e) => setCodeField(i, { code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></Field>
                  <Field label="Quality label"><input className="inp" value={c.label} onChange={(e) => setCodeField(i, { label: e.target.value })} placeholder="Folder – Quality A" /></Field>
                  <button aria-label="Remove code" disabled={codes.length === 1} onClick={() => setCodes(codes.filter((_, k) => k !== i))} className="flex h-12 w-11 items-center justify-center text-muted disabled:opacity-30"><Trash2 size={18} /></button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <Field label="Cost"><MoneyInput value={c.cost} onChange={(v) => setCodeField(i, { cost: v })} /></Field>
                  <Field label="Min"><MoneyInput value={c.min} onChange={(v) => setCodeField(i, { min: v })} /></Field>
                  <Field label="Qty (opt.)"><NumInput value={c.qty} onChange={(v) => setCodeField(i, { qty: v })} /></Field>
                </div>
                {usedCodes.has(c.code) && <div className="mt-1 text-[13px] text-bad">{c.code} is already used by another item</div>}
              </Card>
            ))}
            <Btn block variant="ghost" onClick={() => setCodes([...codes, blankCode(nextCode())])}><Plus size={18} />Add code</Btn>
            {tried && codesInvalid && <div className="text-[13px] text-bad">Each code needs a unique code and a cost</div>}
          </div>
        )}
        <p className="text-[13px] text-muted">Costs and minimum prices are private to you. Workers only see the name, codes, qty and location.</p>
      </div>
    </Sheet>
  )
}
