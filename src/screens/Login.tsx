import { useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useStore } from '../store'
import { Btn, Field, IconBtn, Label, Pill } from '../ui'

const DEMO_CODE = 'K7P4QX9MZ'

export default function Login() {
  const { login, dark, toggleDark, log, toast } = useStore()
  const [step, setStep] = useState<'login' | 'code'>('login')
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')

  const submit = () => {
    const n = name.trim()
    if (/^(owner|admin)/i.test(n)) { setStep('code'); return }
    const nice = n ? n[0].toUpperCase() + n.slice(1) : 'Aman'
    login({ role: 'worker', name: nice })
  }

  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-8 pt-4">
        <div className="flex items-center justify-between">
          <Pill>Click-through prototype · sample data</Pill>
          <IconBtn label={dark ? 'Light mode' : 'Dark mode'} onClick={toggleDark}>{dark ? <Sun size={20} /> : <Moon size={20} />}</IconBtn>
        </div>

        {step === 'login' ? (
          <>
            <h1 className="mt-10 text-[28px] font-semibold tracking-tight">Shop Manager</h1>
            <p className="mt-1 text-muted">Log in with your name and password.</p>
            <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
              <Field label="Name"><input className="inp" autoComplete="username" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aman (type “owner” for owner)" /></Field>
              <Field label="Password"><input className="inp" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Any password works in the demo" /></Field>
              <Btn variant="primary" block type="submit">Log in</Btn>
            </form>
            <div className="my-6 flex items-center gap-3 text-[13px] text-muted"><span className="h-px flex-1 bg-line" />Demo<span className="h-px flex-1 bg-line" /></div>
            <div className="grid gap-2">
              <Btn block onClick={() => setStep('code')}>Log in as Owner</Btn>
              <Btn block onClick={() => login({ role: 'worker', name: 'Aman' })}>Log in as Worker (Aman)</Btn>
            </div>
            <p className="mt-auto pt-10 text-center text-xs text-muted">Sample shop, sample customers, sample sales. Nothing here is real or saved to a server.</p>
          </>
        ) : (
          <CodeStep onBack={() => setStep('login')} onOk={() => { log('Logged in with email code · this device', 'login'); login({ role: 'owner', name: 'Owner' }) }} onResend={() => toast('New code sent (demo)')} />
        )}
      </div>
    </div>
  )
}

function CodeStep({ onBack, onOk, onResend }: { onBack: () => void; onOk: () => void; onResend: () => void }) {
  const [parts, setParts] = useState(['', '', ''])
  const [err, setErr] = useState('')
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]

  const setPart = (i: number, raw: string) => {
    const v = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (v.length > 3) { // the whole code was pasted into one box
      const all = v.slice(0, 9)
      setParts([all.slice(0, 3), all.slice(3, 6), all.slice(6, 9)]); refs[Math.min(2, Math.floor(all.length / 3))].current?.focus(); return
    }
    const next = [...parts]; next[i] = v; setParts(next); setErr('')
    if (v.length === 3 && i < 2) refs[i + 1].current?.focus()
  }
  const verify = () => {
    const code = parts.join('')
    if (code.length < 9) return setErr('Enter all 9 characters')
    if (code !== DEMO_CODE) return setErr('That code is not right. Check the email and try again.')
    onOk()
  }
  return (
    <>
      <h1 className="mt-10 text-[28px] font-semibold tracking-tight">Check your email</h1>
      <p className="mt-1 text-muted">We sent a 9-character code to <b className="text-ink">o****@gmail.com</b>. It works for 10 minutes.</p>
      <button onClick={() => { setParts(['K7P', '4QX', '9MZ']); setErr('') }} className="mt-5 w-full rounded-card border border-line bg-card p-3 text-left active:bg-page">
        <Label>Demo email · tap to fill</Label>
        <div className="mt-1 font-mono text-xl font-semibold tracking-[0.2em] text-ink">K7P-4QX-9MZ</div>
      </button>
      <div className="mt-6 flex items-center justify-between gap-2">
        {parts.map((p, i) => (
          <div key={i} className="contents">
            {i > 0 && <span className="text-xl text-muted">–</span>}
            <input ref={refs[i]} autoFocus={i === 0} value={p} onChange={(e) => setPart(i, e.target.value)} aria-label={`Code part ${i + 1}`}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !p && i > 0) refs[i - 1].current?.focus(); if (e.key === 'Enter') verify() }}
              autoCapitalize="characters" autoComplete="one-time-code" spellCheck={false}
              className="inp h-14 min-w-0 flex-1 text-center font-mono text-2xl font-semibold uppercase tracking-[0.3em]" />
          </div>
        ))}
      </div>
      <div className="mt-2 min-h-5 text-sm text-bad">{err}</div>
      <Btn variant="primary" block className="mt-3" onClick={verify}>Verify and log in</Btn>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Btn variant="ghost" onClick={onBack}>Back</Btn>
        <Btn variant="ghost" onClick={onResend}>Send a new code</Btn>
      </div>
      <p className="mt-6 text-[13px] text-muted">The code is asked once per new phone or computer. Owner-only data stays locked until it is verified.</p>
    </>
  )
}
