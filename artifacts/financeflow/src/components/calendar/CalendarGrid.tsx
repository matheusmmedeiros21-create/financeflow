import { CalendarDay } from './CalendarDay'
import { WEEKDAYS, getCalendarDays } from './calendar-utils'
import type { AgendaEvent, CalendarView } from './calendar-types'

interface CalendarGridProps {
  view: CalendarView
  eventsByDate: Map<string, AgendaEvent[]>
  selectedDate: string | null
  today: string
  onSelectDate: (date: string) => void
}

export function CalendarGrid({
  view,
  eventsByDate,
  selectedDate,
  today,
  onSelectDate,
}: CalendarGridProps) {
  const days = getCalendarDays(view.year, view.month)

  return (
    <section className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)] md:block">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/90">
        {WEEKDAYS.map((weekday, index) => (
          <div
            key={weekday}
            className={`px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.14em] ${index === 0 || index === 6 ? 'text-slate-400' : 'text-slate-500'}`}
          >
            {weekday}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map(day => (
          <CalendarDay
            key={day.date}
            day={day}
            events={eventsByDate.get(day.date) ?? []}
            isToday={day.date === today}
            isSelected={day.date === selectedDate}
            onSelect={onSelectDate}
          />
        ))}
      </div>
    </section>
  )
}
