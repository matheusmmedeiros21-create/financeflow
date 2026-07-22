import { Bell, ChevronRight } from 'lucide-react'
import { daysUntil, formatShortDate, groupEvents } from './calendar-utils'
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
  const groups = groupEvents(events)
  const visibleGroups = groups.slice(0, 4)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:px-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-3 lg:w-64">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
            <Bell size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Próximos vencimentos</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {events.length > 0
                ? `${events.length} registros em ${groups.length} ${groups.length === 1 ? 'título' : 'títulos'}`
                : 'Nenhum alerta nos próximos três dias'}
            </p>
          </div>
        </div>

        {visibleGroups.length > 0 && (
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visibleGroups.map(group => {
              const days = daysUntil(group.date)
              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => onSelectDate(group.date)}
                  className="flex min-w-44 max-w-56 flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-left transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wide text-amber-700">
                      {days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : formatShortDate(group.date)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold text-slate-700">
                      {group.title}
                    </span>
                  </span>
                  {group.events.length > 1 && (
                    <span className="shrink-0 rounded-md bg-white px-1.5 py-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                      {group.events.length}x
                    </span>
                  )}
                  <ChevronRight size={14} className="shrink-0 text-slate-300" aria-hidden="true" />
                </button>
              )
            })}
            {groups.length > visibleGroups.length && (
              <span className="flex shrink-0 items-center px-2 text-xs font-semibold text-slate-500">
                +{groups.length - visibleGroups.length} outros
              </span>
            )}
          </div>
        )}

        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            Ativar notificações
          </button>
        )}
      </div>
    </section>
  )
}
