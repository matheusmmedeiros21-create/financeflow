import { Search, X } from 'lucide-react'
import { formatShortDate } from './calendar-utils'
import type { AgendaEvent } from './calendar-types'

interface CalendarSearchProps {
  query: string
  events: AgendaEvent[]
  onQueryChange: (query: string) => void
  onSelectDate: (date: string) => void
}

export function CalendarSearch({
  query,
  events,
  onQueryChange,
  onSelectDate,
}: CalendarSearchProps) {
  const hasQuery = Boolean(query.trim())

  return (
    <div className="relative">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={17} />
        <span className="sr-only">Buscar compromisso no calendário</span>
        <input
          value={query}
          onChange={event => onQueryChange(event.target.value)}
          placeholder="Buscar compromisso"
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-10 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-sm"
        />
        {hasQuery && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => onQueryChange('')}
            className="absolute right-2 top-1.5 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </label>

      {hasQuery && (
        <div className="absolute left-0 top-12 z-30 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl sm:max-w-md">
          {events.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">Nenhum compromisso encontrado.</p>
          ) : (
            events.slice(0, 30).map(event => (
              <button
                key={event.id}
                type="button"
                onClick={() => {
                  onSelectDate(event.date)
                  onQueryChange('')
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{event.title}</span>
                <span className="shrink-0 text-xs font-semibold text-slate-400">{formatShortDate(event.date)}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
