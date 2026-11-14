import { useState, type ReactNode } from 'react'
import { BookOpen, ChevronRight, KeyRound, LogOut, MessageSquareText, MonitorSmartphone, ScrollText, Settings2, Shapes, Users } from 'lucide-react'
import { useStore } from '../../store'
import { Btn, Card, Label, SubPage } from '../../ui'
import { Workers } from './more/Workers'
import { Ledger } from './more/Ledger'
import { Categories, PinSettings, Shop, Templates } from './more/Settings'
import { ActivityLog, Devices } from './more/Security'

const PAGES: { label: string; sub: string; icon: typeof Users; body: ReactNode }[] = [
  { label: 'Workers', sub: 'Profiles, add, reset password, disable', icon: Users, body: <Workers /> },
  { label: 'Ledger & expenses', sub: 'Every sale, expense, udhar and advance', icon: BookOpen, body: <Ledger /> },
  { label: 'Categories', sub: 'Add, hide or show categories', icon: Shapes, body: <Categories /> },
  { label: 'Message templates', sub: 'Order ready, udhar, offer, reorder', icon: MessageSquareText, body: <Templates /> },
  { label: 'Cost PIN', sub: 'Change, forgot, how long it shows', icon: KeyRound, body: <PinSettings /> },
  { label: 'Activity log', sub: 'Logins, cost reveals, wrong PINs, udhar edits', icon: ScrollText, body: <ActivityLog /> },
  { label: 'Devices', sub: 'Log out one or all', icon: MonitorSmartphone, body: <Devices /> },
  { label: 'Shop settings', sub: 'Name, supplier number, sample data', icon: Settings2, body: <Shop /> },
]

export default function More() {
  const { logout } = useStore()
  const [page, setPage] = useState<number | null>(null)
  if (page !== null) return <SubPage title={PAGES[page].label} onBack={() => setPage(null)}>{PAGES[page].body}</SubPage>
  return (
    <div>
      <Card>
        {PAGES.map((p, i) => (
          <button key={p.label} onClick={() => setPage(i)} className="flex min-h-16 w-full items-center gap-3 border-b border-line px-4 py-3 text-left last:border-0 active:bg-page">
            <p.icon size={20} strokeWidth={1.75} className="shrink-0 text-accent" />
            <div className="min-w-0 flex-1"><div className="font-medium">{p.label}</div><Label>{p.sub}</Label></div>
            <ChevronRight size={18} className="text-muted" />
          </button>
        ))}
      </Card>
      <Btn block className="mt-6" onClick={logout}><LogOut size={18} />Log out</Btn>
    </div>
  )
}
