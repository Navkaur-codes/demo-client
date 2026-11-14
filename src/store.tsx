import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Activity, Category, Customer, Data, Item, PriceCode, RepairCode, Role, Sale } from './types'
import { generate } from './sample'
import { dayKey } from './format'

const KEY = 'clickthrough-data-v4'

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as Data
      // Sample data is relative to the day it was made; regenerate on a new day so "Today" stays alive.
      if (d.version === 4 && d.generatedOn === dayKey(new Date())) return d
    }
  } catch { /* storage blocked: use fresh sample data */ }
  return generate()
}

interface Session { role: Role; name: string }
interface ToastMsg { id: number; text: string; undo?: () => void }

interface Store {
  d: Data
  set: (fn: (d: Data) => Data) => void
  session: Session | null
  login: (s: Session) => void
  logout: () => void
  switchRole: () => void
  dark: boolean
  toggleDark: () => void
  hide: boolean
  toggleHide: () => void
  toast: (text: string, undo?: () => void) => void
  toasts: ToastMsg[]
  dismissToast: (id: number) => void
  log: (what: string, kind: Activity['kind'], bad?: boolean) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Data>(load)
  const [session, setSession] = useState<Session | null>(() => {
    try { const s = sessionStorage.getItem('clickthrough-session'); return s ? JSON.parse(s) : null } catch { return null }
  })
  const [dark, setDark] = useState<boolean>(() => {
    try { const v = localStorage.getItem('clickthrough-dark'); if (v != null) return v === '1' } catch { /* ignore */ }
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [hide, setHide] = useState(false)
  const [toasts, setToasts] = useState<ToastMsg[]>([])
  const tid = useRef(0)

  useEffect(() => {
    const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* ignore */ } }, 300)
    return () => clearTimeout(t)
  }, [d])
  useEffect(() => {
    try { session ? sessionStorage.setItem('clickthrough-session', JSON.stringify(session)) : sessionStorage.removeItem('clickthrough-session') } catch { /* ignore */ }
  }, [session])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('clickthrough-dark', dark ? '1' : '0') } catch { /* ignore */ }
  }, [dark])

  const log = useCallback((what: string, kind: Activity['kind'], bad?: boolean) => {
    const who = session?.role === 'owner' ? 'Owner' : session?.name ?? '—'
    setD((x) => ({ ...x, activity: [{ id: `a${Date.now()}`, ts: new Date().toISOString(), who, what, kind, bad }, ...x.activity] }))
  }, [session])
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback((text: string, undo?: () => void) => {
    const id = ++tid.current
    setToasts((t) => [...t.slice(-1), { id, text, undo }])
    setTimeout(() => dismissToast(id), undo ? 5000 : 2800)
  }, [dismissToast])

  const value = useMemo<Store>(() => ({
    d, set: setD, session, dark, hide, toasts, toast, dismissToast, log,
    login: (s) => { setSession(s); setHide(false) },
    logout: () => setSession(null),
    switchRole: () => setSession((s) => (s?.role === 'owner' ? { role: 'worker', name: 'Aman' } : { role: 'owner', name: 'Owner' })),
    toggleDark: () => setDark((v) => !v),
    toggleHide: () => setHide((v) => !v),
    reset: () => setD(generate()),
  }), [d, session, dark, hide, toasts, toast, dismissToast, log])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

// ---------- pure helpers ----------
export const saleTotal = (s: Sale) => s.lines.reduce((a, l) => a + l.qty * l.price, 0)
export const stockState = (it: Item): 'out' | 'low' | 'in' => (it.qty <= 0 ? 'out' : it.qty <= it.lowAt ? 'low' : 'in')
export const udharBalance = (u: Data['udhar'][0]) => u.amount - u.payments.reduce((a, p) => a + p.amt, 0)
export const customerUdhar = (d: Data, id: string) => d.udhar.filter((u) => u.customerId === id).reduce((a, u) => a + udharBalance(u), 0)
export const custName = (cs: Customer[], id?: string) => (id ? cs.find((c) => c.id === id)?.name ?? '—' : 'Walk-in')
export const matchesCustomer = (c: Customer, q: string) => { const s = q.trim().toLowerCase(); return !s || c.name.toLowerCase().includes(s) || c.phone.includes(s) }
export const catName = (cats: Category[], id: string) => cats.find((c) => c.id === id)?.name ?? ''

// One code box for the worker: a code is either a stock quality (OA) or a repair job (F1). Codes are unique across both.
export type CodeHit = { kind: 'stock'; item: Item; pc: PriceCode } | { kind: 'repair'; rc: RepairCode }
export function findCode(d: Data, code: string): CodeHit | undefined {
  const rc = d.repairs.find((x) => x.code === code)
  if (rc) return { kind: 'repair', rc }
  for (const item of d.items) { const pc = item.codes?.find((c) => c.code === code); if (pc) return { kind: 'stock', item, pc } }
}

interface Totals { sales: number; profit: number; bills: number; cash: number; upi: number; udhar: number; items: number }
export function totals(list: Sale[]): Totals {
  const t: Totals = { sales: 0, profit: 0, bills: list.length, cash: 0, upi: 0, udhar: 0, items: 0 }
  for (const s of list) {
    const v = saleTotal(s)
    t.sales += v; t[s.pay] += v
    for (const l of s.lines) { t.profit += l.qty * (l.price - l.cost); t.items += l.qty }
  }
  return t
}

export function searchItems(items: Item[], cats: Category[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return items
  return items.filter((it) => {
    const hay = [it.name, it.loc, catName(cats, it.cat), ...it.fits, ...(it.codes ?? []).flatMap((c) => [c.code, c.label])].join(' ').toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
