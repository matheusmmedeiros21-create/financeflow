import { cn } from '@/lib/utils'
import { EventBadge } from './EventBadge'
import { formatDate, groupEvents } from './calendar-utils'
import type { AgendaEvent, CalendarDayInfo } from './calendar-types'

interface CalendarDayProps {
  day: CalendarDayInfo
  events: AgendaEvent[]
  isToday: boolean
  isSelected: boolean
  onSelect: (date: string) => void
}

export function CalendarDay({ day, events, isToday, isSelected, onSelect }: CalendarDayProps) {
  const groupedEvents = groupEvents(events)

  return (
    <button
      type="button"
      onClick={() => onSelect(day.date)}
      aria-label={`${formatDate(day.date)}, ${events.length} compromisso(s)`}
      aria-pressed={isSelected}
      className={cn(
        'group relative min-h-28 border-b border-r border-slate-100 p-2.5 text-left transition duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 xl:min-h-30',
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

      {groupedEvents.length > 0 && (
        <div className={cn('mt-2 space-y-1', !day.isCurrentMonth && 'opacity-45')}>
          {groupedEvents.slice(0, 2).map(group => (
            <EventBadge
              key={group.key}
              event={group.representative}
              count={group.events.length}
            />
          ))}
          {groupedEvents.length > 2 && (
            <span className="block px-1.5 pt-0.5 text-[10px] font-semibold text-blue-700 group-hover:underline">
              +{groupedEvents.length - 2} outros
            </span>
          )}
        </div>
      )}
    </button>
  )
}
