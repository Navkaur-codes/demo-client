import { useState, type ReactNode } from 'react'
import {
  ArrowLeftRight, BarChart3, Boxes, CalendarCheck, ClipboardList, Eye, EyeOff, LayoutGrid, Menu, Moon, Package, ShoppingCart, Sun, Users,
} from 'lucide-react'
import { useStore } from './store'
import { Btn, IconBtn, Toasts, cx } from './ui'
import Login from './screens/Login'
import WorkerStock from './screens/worker/Stock'
import Sell from './screens/worker/Sell'
import Orders from './screens/worker/Orders'
import WorkerCustomers from './screens/worker/Customers'
import MyDay from './screens/worker/MyDay'
import Today from './screens/owner/Today'
import Analytics from './screens/owner/Analytics'
import OwnerStock from './screens/owner/OwnerStock'
import OwnerCustomers from './screens/owner/OwnerCustomers'
import More from './screens/owner/More'

export type Nav = (tab: string, arg?: string) => void

const WORKER_TABS = [
  { id: 'stock', label: 'Stock', icon: Package },
  { id: 'sell', label: 'Sell', icon: ShoppingCart },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'myday', label: 'My Day', icon: CalendarCheck },
]
const OWNER_TABS = [
  { id: 'today', label: 'Today', icon: LayoutGrid },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'ostock', label: 'Stock', icon: Boxes },
  { id: 'ocustomers', label: 'Customers', icon: Users },
  { id: 'more', label: 'More', icon: Menu },
]
const TITLES: Record<string, string> = {
  stock: 'Stock', sell: 'New sale', orders: 'Orders', customers: 'Customers', myday: 'My day',
  today: 'Today', analytics: 'Analytics', ostock: 'Stock', ocustomers: 'Customers', more: 'More',
}

export default function App() {
  const { session } = useStore()
  return (
    <>
      {session ? <Shell key={session.role} /> : <Login />}
      <Toasts />
    </>
  )
}

function Shell() {
  const { session, hide, toggleHide, dark, toggleDark, switchRole } = useStore()
  const owner = session!.role === 'owner'
  const tabs = owner ? OWNER_TABS : WORKER_TABS
  const [tab, setTab] = useState(tabs[0].id)
  const [arg, setArg] = useState<string>() // e.g. Today → "See all" low stock opens Stock filtered to Low
  const nav: Nav = (t, a) => { setTab(t); setArg(a); window.scrollTo(0, 0) }

  const screen: Record<string, ReactNode> = {
    stock: <WorkerStock />, sell: <Sell />, orders: <Orders />, customers: <WorkerCustomers />, myday: <MyDay />,
    today: <Today nav={nav} />, analytics: <Analytics />, ostock: <OwnerStock initial={arg} />, ocustomers: <OwnerCustomers />, more: <More />,
  }
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-card p-3 md:flex">
        <div className="px-3 py-3">
          <div className="font-semibold">Shop Manager</div>
          <div className="text-[13px] text-muted">{owner ? 'Owner' : `Worker · ${session!.name}`} · sample data</div>
        </div>
        <nav className="mt-2 flex flex-col gap-1">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => nav(t.id)} className={cx('flex min-h-12 items-center gap-3 rounded-xl px-3 text-left font-medium', tab === t.id ? 'bg-accentsoft text-accent' : 'text-ink active:bg-page')}>
              <t.icon size={20} strokeWidth={1.75} />{t.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-page">
          <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-4">
            <h1 className="min-w-0 flex-1 truncate text-xl font-semibold">{TITLES[tab]}</h1>
            {owner && (
              <IconBtn label={hide ? 'Show amounts' : 'Hide amounts'} onClick={toggleHide} active={hide}>
                {hide ? <EyeOff size={20} /> : <Eye size={20} />}
              </IconBtn>
            )}
            <IconBtn label={dark ? 'Light mode' : 'Dark mode'} onClick={toggleDark}>{dark ? <Sun size={20} /> : <Moon size={20} />}</IconBtn>
            <Btn size="sm" variant="ghost" onClick={switchRole} title="Demo only: switch between owner and worker">
              <ArrowLeftRight size={16} />{owner ? 'Owner' : 'Worker'}
            </Btn>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 pb-28 pt-3 md:pb-10">{screen[tab]}</main>
      </div>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card md:hidden">
        <div className="mx-auto flex max-w-lg">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => nav(t.id)} aria-current={tab === t.id}
              className={cx('flex min-h-[60px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', tab === t.id ? 'text-accent' : 'text-muted')}>
              <t.icon size={22} strokeWidth={tab === t.id ? 2.25 : 1.75} />{t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
