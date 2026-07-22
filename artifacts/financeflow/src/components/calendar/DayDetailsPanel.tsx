import { useState } from 'react'
import { AlertCircle, CalendarClock, CalendarX2, RotateCcw, Search, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatDate,
  formatShortDate,
  getEventLabel,
  getEventTone,
} from './calendar-utils'
import type { AgendaEvent, EventTone } from './calendar-types'

interface DayDetailsPanelProps {
  selectedDate: string | null
  events: AgendaEvent[]
  onMoveToNextMonth: (event: AgendaEvent) => void
  onRestoreDate: (event: AgendaEvent) => void
  onDelete: (event: AgendaEvent) => void
}

const TONE_STYLES: Record<EventTone, { dot: string; badge: string }> = {
  overdue: { dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700 ring-rose-200' },
  urgent: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 ring-amber-200' },
  normal: { dot: 'bg-blue-500', badge: 'bg-blue-50 text-blue-700 ring-blue-200' },
  requested: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
}

export function DayDetailsPanel({
  selectedDate,
  events,
  onMoveToNextMonth,
  onRestoreDate,
  onDelete,
}: DayDetailsPanelProps) {
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR')
  const filteredEvents = normalizedQuery
    ? events.filter(event => event.title.toLocaleLowerCase('pt-BR').includes(normalizedQuery))
    : events

  if (!selectedDate) {
    return (
      <aside className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm xl:sticky xl:top-4">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <CalendarX2 size={22} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-sm font-bold text-slate-800">Selecione uma data</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Clique em um dia para consultar os compromissos e gerenciar o cronograma.
        </p>
      </aside>
    )
  }

  return (
    <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)] xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)]">
      <header className="border-b border-slate-100 px-5 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Dia selecionado</p>
        <h2 className="mt-2 text-lg font-bold capitalize text-slate-950">{formatDate(selectedDate)}</h2>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
            {events.length} {events.length === 1 ? 'compromisso' : 'compromissos'}
          </span>
          {events.some(event => getEventTone(event) === 'overdue') && (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
              <AlertCircle size={13} aria-hidden="true" /> Requer atenção
            </span>
          )}
        </div>
      </header>

      {events.length > 5 && (
        <div className="border-b border-slate-100 px-4 py-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={16} />
            <span className="sr-only">Buscar nos compromissos deste dia</span>
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Buscar neste dia"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </label>
        </div>
      )}

      <div className="max-h-[65vh] space-y-3 overflow-y-auto p-4 xl:max-h-[calc(100vh-15rem)]">
        {events.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarX2 size={20} aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-bold text-slate-700">Dia livre</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">Nenhum compromisso agendado para esta data.</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <p className="px-3 py-10 text-center text-sm text-slate-500">Nenhum resultado para “{query}”.</p>
        ) : (
          filteredEvents.map(event => {
            const tone = getEventTone(event)
            const styles = TONE_STYLES[tone]
            return (
              <article
                key={event.id}
                className="group rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300 hover:shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${styles.dot}`} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold leading-5 text-slate-900">{event.title}</h3>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${styles.badge}`}>
                        {getEventLabel(event)}
                      </span>
                      <span className="text-[11px] text-slate-500">Vence em {formatShortDate(event.date)}</span>
                    </div>
                    {event.requestCount > 0 && (
                      <p className="mt-2 text-[11px] text-slate-500">
                        Data original: {formatShortDate(event.originalDate)} · transferido {event.requestCount} vez(es)
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onMoveToNextMonth(event)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 active:scale-[0.98]"
                  >
                    <CalendarClock size={13} aria-hidden="true" /> Solicitado → próximo mês
                  </button>
                  {event.requestCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onRestoreDate(event)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <RotateCcw size={12} aria-hidden="true" /> Restaurar
                    </button>
                  )}
                  {event.custom && (
                    <button
                      type="button"
                      aria-label={`Excluir ${event.title}`}
                      onClick={() => onDelete(event)}
                      className={cn(
                        'ml-auto rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500',
                      )}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            )
          })
        )}
      </div>
    </aside>
  )
}
