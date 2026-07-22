import { CalendarX2, ChevronRight } from 'lucide-react'
import { formatDate, getEventLabel, getEventTone } from './calendar-utils'
import type { AgendaEvent, CalendarView } from './calendar-types'

interface MobileAgendaProps {
  view: CalendarView
  eventsByDate: Map<string, AgendaEvent[]>
  onSelectDate: (date: string) => void
}

const DOTS = {
  overdue: 'bg-rose-500',
  urgent: 'bg-amber-500',
  normal: 'bg-blue-500',
  requested: 'bg-emerald-500',
} as const

export function MobileAgenda({ view, eventsByDate, onSelectDate }: MobileAgendaProps) {
  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, '0')}`
  const dates = [...eventsByDate.keys()]
    .filter(date => date.startsWith(monthPrefix))
    .sort((a, b) => a.localeCompare(b))

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm md:hidden">
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-bold text-slate-900">Agenda do mês</h2>
        <p className="mt-0.5 text-xs text-slate-500">Toque em uma data para consultar os detalhes.</p>
      </div>
      {dates.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <CalendarX2 size={20} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-slate-700">Nenhum compromisso neste mês</p>
          <p className="mt-1 text-xs text-slate-500">Use “Novo compromisso” para adicionar um vencimento.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {dates.map(date => {
            const events = eventsByDate.get(date) ?? []
            return (
              <button
                key={date}
                type="button"
                onClick={() => onSelectDate(date)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold capitalize text-slate-500">{formatDate(date)}</p>
                  <div className="mt-2 space-y-1.5">
                    {events.slice(0, 3).map(event => {
                      const tone = getEventTone(event)
                      return (
                        <div key={event.id} className="flex items-center gap-2">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${DOTS[tone]}`} />
                          <span className="truncate text-sm text-slate-700">{event.title}</span>
                          <span className="sr-only">{getEventLabel(event)}</span>
                        </div>
                      )
                    })}
                    {events.length > 3 && (
                      <p className="text-xs font-semibold text-blue-700">+{events.length - 3} compromissos</p>
                    )}
                  </div>
                </div>
                <ChevronRight className="shrink-0 text-slate-300" size={18} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
