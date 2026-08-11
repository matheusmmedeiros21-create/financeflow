import { useState } from 'react'
import { AlertCircle, CalendarClock, CalendarX2, CheckCircle2, Paperclip, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatDateHeading,
  formatShortDate,
  getEventLabel,
  getEventTone,
  groupEvents,
} from './calendar-utils'
import type { AgendaEvent, EventTone } from './calendar-types'
import type { EventAttachment } from './attachment-storage'

interface DayDetailsPanelProps {
  selectedDate: string | null
  events: AgendaEvent[]
  attachmentsMap?: Record<string, EventAttachment[]>
  onEdit: (events: AgendaEvent[]) => void
  onToggleRequested: (events: AgendaEvent[]) => void
  onMoveToNextMonth: (events: AgendaEvent[]) => void
  onRestoreDate: (events: AgendaEvent[]) => void
  onDelete: (events: AgendaEvent[]) => Promise<void>
  onManageAttachments?: (event: AgendaEvent) => void
}

const TONE_STYLES: Record<EventTone, { dot: string; badge: string }> = {
  overdue: { dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700' },
  urgent: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800' },
  normal: { dot: 'bg-blue-500', badge: 'bg-blue-50 text-blue-700' },
  requested: { dot: 'bg-blue-600', badge: 'bg-blue-100 text-blue-800' },
}

export function DayDetailsPanel({
  selectedDate,
  events,
  attachmentsMap = {},
  onEdit,
  onToggleRequested,
  onMoveToNextMonth,
  onRestoreDate,
  onDelete,
  onManageAttachments,
}: DayDetailsPanelProps) {
  const [query, setQuery] = useState('')
  const groups = groupEvents(events)
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR')
  const filteredGroups = normalizedQuery
    ? groups.filter(group => group.title.toLocaleLowerCase('pt-BR').includes(normalizedQuery))
    : groups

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
      <header className="border-b border-slate-100 bg-slate-50/60 px-5 py-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700">Dia selecionado</p>
        <h2 className="mt-2 text-lg font-bold leading-6 text-slate-950">
          {formatDateHeading(selectedDate)}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200">
            {groups.length} {groups.length === 1 ? 'título' : 'títulos'} · {events.length} registros
          </span>
          {events.some(event => getEventTone(event) === 'overdue') && (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
              <AlertCircle size={13} aria-hidden="true" /> Requer atenção
            </span>
          )}
        </div>
      </header>

      {groups.length > 5 && (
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

      <div className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto xl:max-h-[calc(100vh-14rem)]">
        {events.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarX2 size={20} aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-bold text-slate-700">Dia livre</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">Nenhum compromisso agendado para esta data.</p>
          </div>
        ) : filteredGroups.length === 0 ? (
          <p className="px-3 py-10 text-center text-sm text-slate-500">Nenhum resultado para “{query}”.</p>
        ) : (
          filteredGroups.map(group => {
            const event = group.representative
            const tone = getEventTone(event)
            const styles = TONE_STYLES[tone]
            const customEvents = group.events.filter(item => item.custom)

            const eventAtts = attachmentsMap[event.id] || []
            const attCount = eventAtts.length

            return (
              <article
                key={group.key}
                className={cn(
                  'px-4 py-4 transition hover:bg-slate-50/70',
                  tone === 'requested' && 'bg-blue-50/70 hover:bg-blue-50',
                )}
              >
                <div className="flex items-start gap-3">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${styles.dot}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <h3 className="min-w-0 flex-1 text-sm font-semibold leading-5 text-slate-900">
                        {group.title}
                      </h3>
                      {group.events.length > 1 && (
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                          {group.events.length}x
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${styles.badge}`}>
                        {getEventLabel(event)}
                      </span>
                      <span className="text-[11px] text-slate-500">{formatShortDate(event.date)}</span>
                    </div>
                    {event.requestCount > 0 && (
                      <p className="mt-2 text-[11px] text-slate-500">
                        Original: {formatShortDate(event.originalDate)} · transferido {event.requestCount} vez(es)
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-5">
                  <button
                    type="button"
                    onClick={() => onEdit(group.events)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 active:scale-[0.98]"
                  >
                    <Pencil size={12} aria-hidden="true" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onManageAttachments?.(event)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 active:scale-[0.98]',
                      attCount > 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    <Paperclip size={12} aria-hidden="true" />
                    {attCount > 0 ? `Anexos (${attCount})` : 'Anexar'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={Boolean(event.requested)}
                    onClick={() => onToggleRequested(group.events)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.98]',
                      event.requested
                        ? 'border-blue-600 bg-blue-600 text-white hover:border-blue-700 hover:bg-blue-700'
                        : 'border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300 hover:bg-blue-100',
                    )}
                  >
                    <CheckCircle2 size={12} aria-hidden="true" /> Solicitado
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveToNextMonth(group.events)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 transition hover:border-blue-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.98]"
                  >
                    <CalendarClock size={13} aria-hidden="true" />{' '}
                    {event.recurrence === 'weekly' ? 'Mover para a próxima sexta' : 'Mover para o próximo mês'}
                  </button>
                  {event.requestCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onRestoreDate(group.events)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <RotateCcw size={12} aria-hidden="true" /> Restaurar
                    </button>
                  )}
                  <button
                    type="button"
                    title={`Excluir compromisso ${group.title}`}
                    aria-label={`Excluir ${group.title}`}
                    onClick={() => {
                      if (window.confirm(`Tem certeza que deseja excluir o compromisso "${group.title}"?`)) {
                        void onDelete(group.events).catch(() => undefined)
                      }
                    }}
                    className={cn(
                      'ml-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-100 bg-rose-50/50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:border-rose-200 hover:bg-rose-100',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 active:scale-[0.98]',
                    )}
                  >
                    <Trash2 size={13} aria-hidden="true" /> Excluir
                  </button>
                </div>
              </article>
            )
          })
        )}
      </div>
    </aside>
  )
}
