import { AlertCircle, CheckCircle2, Circle } from 'lucide-react'
import { getEventLabel, getEventTone } from './calendar-utils'
import type { AgendaEvent } from './calendar-types'

interface EventBadgeProps {
  event: AgendaEvent
}

const TONE_CLASSES = {
  overdue: 'border-rose-200 bg-rose-50 text-rose-800',
  urgent: 'border-amber-200 bg-amber-50 text-amber-900',
  normal: 'border-slate-200 bg-slate-50 text-slate-700',
  requested: 'border-emerald-200 bg-emerald-50 text-emerald-800',
} as const

export function EventBadge({ event }: EventBadgeProps) {
  const tone = getEventTone(event)
  const Icon = tone === 'requested' ? CheckCircle2 : tone === 'normal' ? Circle : AlertCircle

  return (
    <div
      title={`${event.title} — ${getEventLabel(event)}`}
      className={`flex min-w-0 items-center gap-1.5 rounded-md border px-1.5 py-1 text-[11px] font-medium leading-none ${TONE_CLASSES[tone]}`}
    >
      <Icon size={11} className="shrink-0" aria-hidden="true" />
      <span className="truncate">{event.title}</span>
      <span className="sr-only">{getEventLabel(event)}</span>
    </div>
  )
}
