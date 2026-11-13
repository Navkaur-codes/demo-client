import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { useStore } from '../store'
import { Field, LinkBtn, Sheet } from '../ui'
import { fill, waLink } from '../format'

// Editable WhatsApp message from a template; opens wa.me, the user taps Send there.
export function MessageSheet({ onClose, phone, templateId, values, title }: { onClose: () => void; phone: string; templateId: string; values: Record<string, string>; title: string }) {
  const { d } = useStore()
  const body = d.templates.find((t) => t.id === templateId)?.body ?? ''
  const [text, setText] = useState(() => fill(body, { shop: d.settings.shopName, ...values }))
  return (
    <Sheet onClose={onClose} title={title} footer={<LinkBtn variant="primary" block href={waLink(phone, text)} onClick={onClose}><MessageCircle size={18} />Open WhatsApp</LinkBtn>}>
      <Field label={`Message to +91 ${phone}`}><textarea className="inp min-h-36" value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <p className="mt-2 text-[13px] text-muted">WhatsApp opens with this message filled in. You tap Send there.</p>
    </Sheet>
  )
}
