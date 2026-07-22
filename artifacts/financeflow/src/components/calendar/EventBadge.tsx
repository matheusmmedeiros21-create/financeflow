import { getEventLabel, getEventTone } from './calendar-utils'
import type { AgendaEvent } from './calendar-types'

interface EventBadgeProps {
  event: AgendaEvent
  count: number
}

const TONE_CLASSES = {
  overdue: 'bg-rose-500',
  urgent: 'bg-amber-500',
  normal: 'bg-blue-500',
  requested: 'bg-emerald-500',
} as const

export function EventBadge({ event, count }: EventBadgeProps) {
  const tone = getEventTone(event)

  return (
    <div
      title={`${event.title} — ${getEventLabel(event)}`}
      className="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-[11px] font-medium leading-none text-slate-700 transition group-hover:bg-white/80"
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_CLASSES[tone]}`} aria-hidden="true" />
      <span className="truncate">{event.title}</span>
      {count > 1 && (
        <span className="ml-auto shrink-0 rounded bg-slate-200/70 px-1 py-0.5 text-[9px] font-bold text-slate-500">
          {count}x
        </span>
      )}
      <span className="sr-only">{getEventLabel(event)}</span>
    </div>
  )
}
