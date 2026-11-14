import { useState } from 'react'
import { useStore } from '../store'
import { Btn, Chip, ChipRow, Field, MoneyInput, Sheet } from '../ui'
import { rupees } from '../format'

const COMMON = ['Tea & snacks', 'Courier', 'Auto fare', 'Packing bags', 'Shop rent', 'Electricity bill']

// Owner and worker both add expenses; each is saved with who added it.
export function ExpenseSheet({ onClose }: { onClose: () => void }) {
  const { set, session, toast } = useStore()
  const [label, setLabel] = useState('')
  const [amt, setAmt] = useState('')
  const save = () => {
    const by = session!.role === 'owner' ? 'Owner' : session!.name
    set((x) => ({ ...x, expenses: [...x.expenses, { id: `e${Date.now()}`, ts: new Date().toISOString(), label: label.trim(), amount: Number(amt), by }] }))
    toast(`Expense saved · ${rupees(Number(amt))}`)
    onClose()
  }
  return (
    <Sheet onClose={onClose} title="Add expense" footer={<Btn variant="primary" block disabled={!label.trim() || !Number(amt)} onClick={save}>Save expense</Btn>}>
      <div className="space-y-4">
        <Field label="What for"><input className="inp" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Tea, courier" /></Field>
        <ChipRow>{COMMON.map((x) => <Chip key={x} active={label === x} onClick={() => setLabel(x)}>{x}</Chip>)}</ChipRow>
        <Field label="Amount"><MoneyInput value={amt} onChange={setAmt} /></Field>
      </div>
    </Sheet>
  )
}
