import { cn } from '@/lib/utils'
import { EventBadge } from './EventBadge'
import { formatDate } from './calendar-utils'
import type { AgendaEvent, CalendarDayInfo } from './calendar-types'

interface CalendarDayProps {
  day: CalendarDayInfo
  events: AgendaEvent[]
  isToday: boolean
  isSelected: boolean
  onSelect: (date: string) => void
}

export function CalendarDay({ day, events, isToday, isSelected, onSelect }: CalendarDayProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(day.date)}
      aria-label={`${formatDate(day.date)}, ${events.length} compromisso(s)`}
      aria-pressed={isSelected}
      className={cn(
        'group relative min-h-32 border-b border-r border-slate-100 p-2 text-left transition duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 xl:min-h-36',
        day.isWeekend ? 'bg-slate-50/70' : 'bg-white',
        !day.isCurrentMonth && 'bg-slate-50/40 text-slate-300',
        day.isCurrentMonth && 'hover:bg-blue-50/45',
        isSelected && 'z-[1] bg-blue-50/70 ring-2 ring-inset ring-blue-500',
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-semibold text-slate-600',
            isToday && 'bg-slate-950 text-white shadow-sm',
            !day.isCurrentMonth && !isToday && 'text-slate-300',
          )}
        >
          {day.day}
        </span>
        {events.length > 0 && (
          <span className="text-[10px] font-semibold text-slate-400">{events.length}</span>
        )}
      </div>

      {events.length > 0 && (
        <div className={cn('mt-2 space-y-1', !day.isCurrentMonth && 'opacity-45')}>
          {events.slice(0, 3).map(event => (
            <EventBadge key={event.id} event={event} />
          ))}
          {events.length > 3 && (
            <span className="block px-1 text-[11px] font-semibold text-blue-700 group-hover:underline">
              +{events.length - 3} compromissos
            </span>
          )}
        </div>
      )}
    </button>
  )
}
