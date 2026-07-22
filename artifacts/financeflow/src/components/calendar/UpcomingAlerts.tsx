import { Bell, ChevronRight } from 'lucide-react'
import { daysUntil, formatShortDate } from './calendar-utils'
import type { AgendaEvent } from './calendar-types'

interface UpcomingAlertsProps {
  events: AgendaEvent[]
  notificationPermission: NotificationPermission | 'unsupported'
  onEnableNotifications: () => void
  onSelectDate: (date: string) => void
}

export function UpcomingAlerts({
  events,
  notificationPermission,
  onEnableNotifications,
  onSelectDate,
}: UpcomingAlertsProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-50/60 shadow-sm">
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-amber-700 shadow-sm ring-1 ring-amber-200">
            <Bell size={17} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-amber-950">Avisos de vencimento</h2>
            <p className="mt-0.5 text-xs leading-5 text-amber-900/80">
              {events.length
                ? `${events.length} compromisso(s) vencem hoje ou nos próximos três dias.`
                : 'Tudo em ordem: nenhum vencimento nos próximos três dias.'}
            </p>
          </div>
        </div>
        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="shrink-0 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 shadow-sm transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            Ativar notificações
          </button>
        )}
      </div>

      {events.length > 0 && (
        <div className="border-t border-amber-200/70 bg-white/45 px-4 py-2 sm:px-5">
          <div className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {events.slice(0, 8).map(event => {
              const days = daysUntil(event.date)
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onSelectDate(event.date)}
                  className="flex min-w-56 items-center gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-left shadow-sm transition hover:border-amber-300 hover:shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wide text-amber-700">
                      {days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : formatShortDate(event.date)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold text-slate-700">{event.title}</span>
                  </span>
                  <ChevronRight size={15} className="shrink-0 text-amber-500" aria-hidden="true" />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
