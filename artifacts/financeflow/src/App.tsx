import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { AGENDA_DATA } from './agendaData'

type AgendaEvent = {
  id: string
  title: string
  date: string
  originalDate: string
  custom?: boolean
  requestCount: number
}

type EventUpdate = {
  date: string
  requestCount: number
}

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const EVENTS_STORAGE_KEY = 'financeflow-agenda-events'
const UPDATES_STORAGE_KEY = 'financeflow-agenda-updates'

function formatDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(
    new Date(`${date}T12:00:00`),
  )
}

function formatShortDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${date}T12:00:00`))
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function daysUntil(date: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const eventDate = new Date(`${date}T12:00:00`)
  return Math.round((eventDate.getTime() - today.getTime()) / 86_400_000)
}

function moveToNextMonth(date: string) {
  const current = new Date(`${date}T12:00:00`)
  const desiredDay = current.getDate()
  const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1, 12)
  const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
  nextMonth.setDate(Math.min(desiredDay, lastDay))
  return [
    nextMonth.getFullYear(),
    String(nextMonth.getMonth() + 1).padStart(2, '0'),
    String(nextMonth.getDate()).padStart(2, '0'),
  ].join('-')
}

function cleanTitle(title: string) {
  return title.replaceAll('&amp;', '&').trim()
}

export default function App() {
  const today = new Date()
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const [currentDate, setCurrentDate] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  })
  const [selectedDate, setSelectedDate] = useState<string | null>(todayKey)
  const [search, setSearch] = useState('')
  const [customEvents, setCustomEvents] = useState<AgendaEvent[]>(() =>
    readStorage(EVENTS_STORAGE_KEY, []),
  )
  const [eventUpdates, setEventUpdates] = useState<Record<string, EventUpdate>>(() =>
    readStorage(UPDATES_STORAGE_KEY, {}),
  )
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  const notifiedEvents = useRef(new Set<string>())

  const events = useMemo<AgendaEvent[]>(() => {
    const imported = Object.values(AGENDA_DATA).flatMap(entry =>
      entry.items.map(item => {
        const id = `${entry.date}-${item.cod}`
        const update = eventUpdates[id]
        return {
          id,
          title: cleanTitle(item.forn),
          date: update?.date ?? entry.date,
          originalDate: entry.date,
          requestCount: update?.requestCount ?? 0,
        }
      }),
    )

    const customized = customEvents.map(event => {
      const update = eventUpdates[event.id]
      return {
        ...event,
        date: update?.date ?? event.date,
        requestCount: update?.requestCount ?? event.requestCount ?? 0,
      }
    })

    return [...imported, ...customized]
  }, [customEvents, eventUpdates])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>()
    for (const event of events) {
      map.set(event.date, [...(map.get(event.date) ?? []), event])
    }
    return map
  }, [events])

  const visibleEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return events
      .filter(event => !query || event.title.toLocaleLowerCase('pt-BR').includes(query))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  }, [events, search])

  const upcomingEvents = useMemo(
    () =>
      events
        .filter(event => {
          const days = daysUntil(event.date)
          return days >= 0 && days <= 3
        })
        .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)),
    [events],
  )

  const firstDay = new Date(currentDate.year, currentDate.month, 1).getDay()
  const daysInMonth = new Date(currentDate.year, currentDate.month + 1, 0).getDate()
  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : []

  useEffect(() => {
    if (notificationPermission !== 'granted') return

    const notifyUpcomingEvents = () => {
      for (const event of upcomingEvents) {
        const days = daysUntil(event.date)
        const key = `${event.id}-${event.date}`
        if (notifiedEvents.current.has(key)) continue
        const when = days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${days} dias`
        new Notification('Vencimento próximo', {
          body: `${event.title} — ${when}`,
        })
        notifiedEvents.current.add(key)
      }
    }

    notifyUpcomingEvents()
    const timer = window.setInterval(notifyUpcomingEvents, 60 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [notificationPermission, upcomingEvents])

  function openDate(eventDate: string) {
    const parsed = new Date(`${eventDate}T12:00:00`)
    setSelectedDate(eventDate)
    setCurrentDate({ year: parsed.getFullYear(), month: parsed.getMonth() })
  }

  async function enableNotifications() {
    if (!('Notification' in window)) return
    setNotificationPermission(await Notification.requestPermission())
  }

  function changeMonth(direction: number) {
    const next = new Date(currentDate.year, currentDate.month + direction, 1)
    setCurrentDate({ year: next.getFullYear(), month: next.getMonth() })
    setSelectedDate(null)
  }

  function markAsRequested(event: AgendaEvent) {
    const nextDate = moveToNextMonth(event.date)
    const nextUpdates = {
      ...eventUpdates,
      [event.id]: {
        date: nextDate,
        requestCount: event.requestCount + 1,
      },
    }
    setEventUpdates(nextUpdates)
    localStorage.setItem(UPDATES_STORAGE_KEY, JSON.stringify(nextUpdates))
    openDate(nextDate)
  }

  function restoreOriginalDate(event: AgendaEvent) {
    const nextUpdates = { ...eventUpdates }
    delete nextUpdates[event.id]
    setEventUpdates(nextUpdates)
    localStorage.setItem(UPDATES_STORAGE_KEY, JSON.stringify(nextUpdates))
    openDate(event.originalDate)
  }

  function saveEvent(formEvent: FormEvent) {
    formEvent.preventDefault()
    if (!title.trim() || !date) return
    const nextEvent: AgendaEvent = {
      id: crypto.randomUUID(),
      title: title.trim(),
      date,
      originalDate: date,
      custom: true,
      requestCount: 0,
    }
    const next = [...customEvents, nextEvent]
    setCustomEvents(next)
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(next))
    setTitle('')
    setDate('')
    setShowForm(false)
    openDate(nextEvent.date)
  }

  function removeCustomEvent(event: AgendaEvent) {
    const nextEvents = customEvents.filter(item => item.id !== event.id)
    const nextUpdates = { ...eventUpdates }
    delete nextUpdates[event.id]
    setCustomEvents(nextEvents)
    setEventUpdates(nextUpdates)
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(nextEvents))
    localStorage.setItem(UPDATES_STORAGE_KEY, JSON.stringify(nextUpdates))
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
              FinanceFlow
            </p>
            <h1 className="mt-1 text-2xl font-bold">Calendário de vencimentos</h1>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={17} /> Novo vencimento
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 pt-6">
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 text-amber-700" size={20} />
              <div>
                <h2 className="font-bold text-amber-950">Avisos de vencimento</h2>
                <p className="text-sm text-amber-900">
                  {upcomingEvents.length
                    ? `${upcomingEvents.length} título(s) vencem hoje ou nos próximos 3 dias.`
                    : 'Nenhum vencimento nos próximos 3 dias.'}
                </p>
              </div>
            </div>
            {notificationPermission !== 'granted' &&
              notificationPermission !== 'unsupported' && (
                <button
                  onClick={enableNotifications}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100"
                >
                  <Bell size={16} /> Ativar notificações
                </button>
              )}
          </div>
          {upcomingEvents.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {upcomingEvents.slice(0, 8).map(event => (
                <button
                  key={event.id}
                  onClick={() => openDate(event.date)}
                  className="rounded-lg bg-white px-3 py-1.5 text-left text-sm shadow-sm hover:bg-amber-100"
                >
                  <span className="font-semibold">
                    {daysUntil(event.date) === 0
                      ? 'Hoje'
                      : daysUntil(event.date) === 1
                        ? 'Amanhã'
                        : formatShortDate(event.date)}
                  </span>
                  <span className="ml-1 text-slate-700">— {event.title}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <button
              aria-label="Mês anterior"
              onClick={() => changeMonth(-1)}
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="text-lg font-bold">
              {MONTHS[currentDate.month]} de {currentDate.year}
            </h2>
            <button
              aria-label="Próximo mês"
              onClick={() => changeMonth(1)}
              className="rounded-lg p-2 hover:bg-slate-100"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 px-2 py-2 text-center text-xs font-semibold text-slate-500">
            {WEEKDAYS.map(day => (
              <div key={day}>{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-slate-100">
            {Array.from({ length: firstDay }).map((_, index) => (
              <div className="min-h-28 bg-white" key={`empty-${index}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const key = `${currentDate.year}-${String(currentDate.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const dayEvents = eventsByDate.get(key) ?? []
              const isSelected = selectedDate === key
              const isToday = key === todayKey

              return (
                <button
                  key={key}
                  onClick={() => setSelectedDate(isSelected ? null : key)}
                  className={`min-h-28 bg-white p-2 text-left transition hover:bg-blue-50 ${isSelected ? 'ring-2 ring-inset ring-blue-500' : ''}`}
                >
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${isToday ? 'bg-blue-600 text-white' : ''}`}
                  >
                    {day}
                  </span>
                  {dayEvents.length > 0 && (
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 3).map(event => (
                        <p
                          key={event.id}
                          className={`truncate rounded px-1.5 py-0.5 text-xs font-medium ${event.requestCount ? 'bg-emerald-50 text-emerald-800' : 'bg-blue-50 text-blue-800'}`}
                        >
                          {event.title}
                        </p>
                      ))}
                      {dayEvents.length > 3 && (
                        <p className="px-1 text-xs font-semibold text-blue-600">
                          +{dayEvents.length - 3} vencimentos
                        </p>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold">
              {selectedDate ? formatDate(selectedDate) : 'Selecione um dia'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Marque “Solicitado” para transferir o vencimento ao próximo mês.
            </p>
            <div className="mt-4 space-y-3">
              {selectedDate && selectedEvents.length === 0 && (
                <p className="text-sm text-slate-500">Nenhum vencimento neste dia.</p>
              )}
              {selectedEvents.map(event => (
                <article key={event.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${event.requestCount ? 'bg-emerald-500' : 'bg-blue-500'}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800">{event.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Vencimento: {formatShortDate(event.date)}
                      </p>
                      {event.requestCount > 0 && (
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          Solicitado e transferido {event.requestCount} vez(es)
                        </p>
                      )}
                    </div>
                    {event.custom && (
                      <button
                        aria-label={`Excluir ${event.title}`}
                        onClick={() => removeCustomEvent(event)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => markAsRequested(event)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CalendarClock size={14} /> Solicitado → próximo mês
                    </button>
                    {event.requestCount > 0 && (
                      <button
                        onClick={() => restoreOriginalDate(event)}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                      >
                        Restaurar data original
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 text-slate-400"
                size={17}
              />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Buscar título"
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </label>
            <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
              {visibleEvents.slice(0, 100).map(event => (
                <button
                  key={event.id}
                  onClick={() => openDate(event.date)}
                  className="block w-full text-left"
                >
                  <p className="text-xs font-semibold text-blue-600">
                    {formatShortDate(event.date)}
                  </p>
                  <p className="truncate text-sm text-slate-700">{event.title}</p>
                </button>
              ))}
              {visibleEvents.length > 100 && (
                <p className="text-xs text-slate-500">Mostrando os primeiros 100 resultados.</p>
              )}
            </div>
          </section>
        </aside>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-10 grid place-items-center bg-black/30 p-4">
          <form onSubmit={saveEvent} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold">Novo vencimento</h2>
            <p className="mt-1 text-sm text-slate-500">Informe somente o título e a data.</p>
            <label className="mt-5 block text-sm font-semibold">
              Título
              <input
                autoFocus
                value={title}
                onChange={event => setTitle(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
              />
            </label>
            <label className="mt-4 block text-sm font-semibold">
              Data de vencimento
              <input
                type="date"
                value={date}
                onChange={event => setDate(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-500"
              />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
