import { custName, useStore } from '../store'
import type { LineKind, Sale, SaleLine } from '../types'
import { Money, Row, cx } from '../ui'
import { time } from '../format'

export const KIND_LABEL: Record<LineKind, string> = { stock: 'Stock', repair: 'Repair', spot: 'On-spot', preorder: 'Pre-order' }

// One line of a sale. Profit and the below-minimum flag only when `owner`.
export function SaleLineRow({ s, l, owner }: { s: Sale; l: SaleLine; owner?: boolean }) {
  const { d } = useStore()
  const profit = (l.price - l.cost) * l.qty
  const below = owner && l.price < l.min
  return (
    <Row tone={below ? 'bad' : undefined}
      title={<>{l.name}{l.code && <span className="text-muted"> · {l.code}</span>}{l.qty > 1 && <span className="text-muted"> ×{l.qty}</span>}</>}
      sub={<span className="num">{time(s.ts)}{l.kind !== 'stock' && ` · ${KIND_LABEL[l.kind]}`} · {owner ? `${s.worker} · ` : ''}{custName(d.customers, s.customerId)} · {s.pay.toUpperCase()}{below && ' · below min'}</span>}
      right={<div><Money v={l.price * l.qty} className="font-semibold" />{owner && <div className={cx('text-xs', profit >= 0 ? 'text-ok' : 'text-bad')}><Money v={profit} /></div>}</div>} />
  )
}
