import { useState } from 'react'
import { useStore } from '../../../store'
import type { Activity } from '../../../types'
import { Btn, Card, Chip, ChipRow, Label, Pill, Row } from '../../../ui'
import { dateShort, time } from '../../../format'

const KINDS: [Activity['kind'] | 'all', string][] = [['all', 'All'], ['login', 'Logins'], ['cost', 'Cost reveals'], ['pin', 'PIN'], ['udhar', 'Udhar edits']]

export function ActivityLog() {
  const { d } = useStore()
  const [kind, setKind] = useState<Activity['kind'] | 'all'>('all')
  const list = d.activity.filter((a) => kind === 'all' || a.kind === kind).sort((a, b) => b.ts.localeCompare(a.ts))
  return (
    <div>
      <ChipRow>{KINDS.map(([k, l]) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{l}</Chip>)}</ChipRow>
      <Card className="mt-3">
        {list.map((a) => <Row key={a.id} tone={a.bad ? 'bad' : undefined} title={a.what} sub={<span className="num">{a.who} · {dateShort(a.ts)} {time(a.ts)}</span>} />)}
        {!list.length && <div className="p-4 text-muted">Nothing here yet.</div>}
      </Card>
      <div className="mt-2"><Label>Nobody can edit or delete the log.</Label></div>
    </div>
  )
}

export function Devices() {
  const { d, set, toast, log } = useStore()
  const logOut = (keep: (id: string, current?: boolean) => boolean, what: string) => {
    set((x) => ({ ...x, devices: x.devices.filter((z) => keep(z.id, z.current)) }))
    log(what, 'device'); toast(what)
  }
  return (
    <div>
      <Card>
        {d.devices.map((x) => (
          <Row key={x.id} title={x.name} sub={`${x.who} · last seen ${dateShort(x.lastSeen)} ${time(x.lastSeen)}`}
            right={x.current ? <Pill tone="accent">This device</Pill> : <Btn size="sm" variant="danger" onClick={() => logOut((id) => id !== x.id, `Logged out · ${x.name}`)}>Log out</Btn>} />
        ))}
      </Card>
      <Btn variant="danger" block className="mt-3" onClick={() => logOut((_, current) => !!current, 'Logged out all other devices')}>Log out all other devices</Btn>
    </div>
  )
}
