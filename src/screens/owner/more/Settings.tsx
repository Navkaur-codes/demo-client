import { useState } from 'react'
import { useStore } from '../../../store'
import { Btn, Card, Chip, Field, Label, NumInput, Section, Segmented, Sheet, cx } from '../../../ui'

export function Categories() {
  const { d, set, toast } = useStore()
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [name, setName] = useState('')
  const count = (cat: string, type?: string) => d.items.filter((i) => i.cat === cat && (!type || i.type === type)).length
  const toggleHidden = (cat: string, type?: string) => set((x) => ({
    ...x, categories: x.categories.map((c) => (c.id !== cat ? c : type ? { ...c, types: c.types.map((t) => (t.id === type ? { ...t, hidden: !t.hidden } : t)) } : { ...c, hidden: !c.hidden })),
  }))
  const addType = () => {
    set((x) => ({ ...x, categories: x.categories.map((c) => (c.id === addingTo ? { ...c, types: [...c.types, { id: `t${Date.now()}`, name: name.trim() }] } : c)) }))
    toast(`Type added · ${name.trim()}`)
    setName(''); setAddingTo(null)
  }
  return (
    <div className="space-y-3">
      <Label>Tap a type to hide or show it. Hidden types keep their old sales in reports.</Label>
      {d.categories.map((c) => (
        <Card key={c.id} className="p-4">
          <div className="flex items-center gap-2">
            <div className={cx('flex-1 font-semibold', c.hidden && 'text-muted line-through')}>{c.name} <span className="font-normal text-muted">· {count(c.id)} items</span></div>
            <Btn size="sm" variant="ghost" onClick={() => toggleHidden(c.id)}>{c.hidden ? 'Show' : 'Hide'}</Btn>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {c.types.map((t) => <Chip key={t.id} onClick={() => toggleHidden(c.id, t.id)}>{t.name} · {t.hidden ? 'hidden' : count(c.id, t.id)}</Chip>)}
            <Chip onClick={() => setAddingTo(c.id)}>+ Type</Chip>
          </div>
        </Card>
      ))}
      {addingTo && (
        <Sheet onClose={() => setAddingTo(null)} title={`New type in ${d.categories.find((c) => c.id === addingTo)?.name}`} footer={<Btn variant="primary" block disabled={!name.trim()} onClick={addType}>Add type</Btn>}>
          <Field label="Type name"><input className="inp" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="e.g. Magnetic" /></Field>
        </Sheet>
      )}
    </div>
  )
}

export function Templates() {
  const { d, set, toast } = useStore()
  const [draft, setDraft] = useState(() => Object.fromEntries(d.templates.map((t) => [t.id, t.body])))
  return (
    <div className="space-y-4">
      <Label>Placeholders: {'{name} {item} {balance} {shop} {items}'}</Label>
      {d.templates.map((t) => (
        <Field key={t.id} label={t.name}><textarea className="inp min-h-28" value={draft[t.id]} onChange={(e) => setDraft({ ...draft, [t.id]: e.target.value })} /></Field>
      ))}
      <Btn variant="primary" block onClick={() => { set((x) => ({ ...x, templates: x.templates.map((t) => ({ ...t, body: draft[t.id] })) })); toast('Templates saved') }}>Save templates</Btn>
    </div>
  )
}

const pinInput = (value: string, onChange: (v: string) => void) => (
  <input className="inp num" type="password" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
)

export function PinSettings() {
  const { d, set, toast, log } = useStore()
  const [mode, setMode] = useState<'change' | 'forgot' | null>(null)
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="font-medium">Cost PIN is on</div>
        <Label>{d.settings.pin.length}-digit PIN · asked before any cost or minimum price shows · 5 wrong tries lock it for 5 minutes</Label>
        <div className="mt-3 grid grid-cols-2 gap-2"><Btn onClick={() => setMode('change')}>Change PIN</Btn><Btn variant="ghost" onClick={() => setMode('forgot')}>Forgot PIN</Btn></div>
      </Card>
      <Field label="Show the cost for">
        <Segmented value={String(d.settings.pinSeconds)} onChange={(v) => { set((x) => ({ ...x, settings: { ...x.settings, pinSeconds: Number(v) as 5 | 10 | 30 } })); toast(`Cost shows for ${v} seconds`) }}
          options={[{ value: '5', label: '5 s' }, { value: '10', label: '10 s' }, { value: '30', label: '30 s' }]} />
      </Field>
      {mode && <NewPinSheet mode={mode} onClose={() => setMode(null)} onSave={(pin) => {
        set((x) => ({ ...x, settings: { ...x.settings, pin } }))
        log(mode === 'change' ? 'Changed cost PIN' : 'Reset cost PIN with password', 'pin')
        toast('Cost PIN saved'); setMode(null)
      }} />}
    </div>
  )
}

function NewPinSheet({ mode, onClose, onSave }: { mode: 'change' | 'forgot'; onClose: () => void; onSave: (pin: string) => void }) {
  const { d } = useStore()
  const [current, setCurrent] = useState('')
  const [pin, setPin] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState('')
  const save = () => {
    if (mode === 'change' && current !== d.settings.pin) return setErr('Current PIN is wrong')
    if (mode === 'forgot' && !current) return setErr('Enter your login password')
    if (pin.length < 4) return setErr('PIN must be 4–6 digits')
    if (pin !== again) return setErr('New PINs do not match')
    onSave(pin)
  }
  return (
    <Sheet onClose={onClose} title={mode === 'change' ? 'Change cost PIN' : 'Forgot cost PIN'} footer={<Btn variant="primary" block onClick={save}>Save new PIN</Btn>}>
      <div className="space-y-4">
        {mode === 'change'
          ? <Field label="Current PIN">{pinInput(current, setCurrent)}</Field>
          : <Field label="Your login password"><input className="inp" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Any password in the demo" /></Field>}
        <Field label="New PIN (4–6 digits)">{pinInput(pin, setPin)}</Field>
        <Field label="New PIN again" error={err}>{pinInput(again, setAgain)}</Field>
      </div>
    </Sheet>
  )
}

export function Shop() {
  const { d, set, toast, reset } = useStore()
  const [name, setName] = useState(d.settings.shopName)
  const [supplier, setSupplier] = useState(d.settings.supplierPhone)
  const [low, setLow] = useState(String(d.settings.defaultLowAt))
  const [confirmReset, setConfirmReset] = useState(false)
  const save = () => { set((x) => ({ ...x, settings: { ...x.settings, shopName: name, supplierPhone: supplier, defaultLowAt: Number(low) } })); toast('Shop settings saved') }
  return (
    <div className="space-y-4">
      <Field label="Shop name"><input className="inp" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Supplier WhatsApp number"><NumInput value={supplier} onChange={(v) => setSupplier(v.slice(0, 10))} /></Field>
      <Field label="Default low-stock alert for new items"><NumInput value={low} onChange={setLow} /></Field>
      <Btn variant="primary" block onClick={save}>Save</Btn>
      <Section title="Sample data">
        <Card className="p-4">
          <Label>This prototype keeps its sample data in this browser only. Reset brings back the starting sample shop.</Label>
          <Btn variant="danger" block className="mt-3" onClick={() => setConfirmReset(true)}>Reset sample data</Btn>
        </Card>
      </Section>
      {confirmReset && (
        <Sheet onClose={() => setConfirmReset(false)} title="Reset sample data?" footer={<div className="grid grid-cols-2 gap-2"><Btn onClick={() => setConfirmReset(false)}>Cancel</Btn><Btn variant="primary" onClick={() => { reset(); setConfirmReset(false); toast('Sample data reset') }}>Reset</Btn></div>}>
          <p className="text-muted">All sales, customers and changes made in this demo go back to the starting sample.</p>
        </Sheet>
      )}
    </div>
  )
}
