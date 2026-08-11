import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { CollaborationExperience } from './CollaborationExperience'
import { MONTHS } from './calendar-utils'
import type { CalendarView } from './calendar-types'
import type { SharedSyncStatus } from '../../hooks/use-shared-calendar'

interface CalendarHeaderProps {
  view: CalendarView
  syncStatus: SharedSyncStatus
  onChangeMonth: (direction: number) => void
  onToday: () => void
  onNewEvent: () => void
}

const SYNC_LABELS: Record<SharedSyncStatus, string> = {
  connecting: 'Conectando',
  online: 'Público',
  syncing: 'Publicando',
  offline: 'Sem conexão',
}

export function CalendarHeader({
  view,
  syncStatus,
  onChangeMonth,
  onToday,
  onNewEvent,
}: CalendarHeaderProps) {
  const syncClasses = syncStatus === 'online'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : syncStatus === 'offline'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-blue-200 bg-blue-50 text-blue-700'

  return (
    <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <CalendarDays size={17} aria-hidden="true" />
              FinanceFlow
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Calendário financeiro
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500 sm:text-base">
              Acompanhe vencimentos, organize solicitações e antecipe os próximos compromissos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <CollaborationExperience />
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold ${syncClasses}`}
              title={syncStatus === 'offline'
                ? 'Não é possível publicar alterações enquanto o banco estiver indisponível.'
                : 'Os dados deste calendário ficam no banco público e aparecem para todos.'}
            >
              {syncStatus === 'online' ? (
                <Cloud size={16} aria-hidden="true" />
              ) : syncStatus === 'offline' ? (
                <CloudOff size={16} aria-hidden="true" />
              ) : (
                <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
              )}
              {SYNC_LABELS[syncStatus]}
            </div>
            <button
              type="button"
              onClick={onToday}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.98]"
            >
              Hoje
            </button>
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                aria-label="Ir para o mês anterior"
                onClick={() => onChangeMonth(-1)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-95"
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
              <p className="min-w-40 px-2 text-center text-sm font-bold capitalize text-slate-900 sm:min-w-48 sm:text-base">
                {MONTHS[view.month]} {view.year}
              </p>
              <button
                type="button"
                aria-label="Ir para o próximo mês"
                onClick={() => onChangeMonth(1)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-95"
              >
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={onNewEvent}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.98]"
            >
              <Plus size={17} aria-hidden="true" />
              <span className="hidden sm:inline">Novo compromisso</span>
              <span className="sm:hidden">Novo</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
