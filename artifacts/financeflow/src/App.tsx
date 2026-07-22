import { FormEvent, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Search, Trash2 } from 'lucide-react'
import { AGENDA_DATA } from './agendaData'

type Event = { id: string; title: string; date: string; custom?: boolean }

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const STORAGE_KEY = 'financeflow-agenda-events'

function formatDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(
    new Date(`${date}T12:00:00`),
  )
}

function readCustomEvents(): Event[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

export default function App() {
  const today = new Date()
  const [currentDate, setCurrentDate] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [customEvents, setCustomEvents] = useState<Event[]>(readCustomEvents)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')

  const events = useMemo<Event[]>(() => {
    const imported = Object.values(AGENDA_DATA).flatMap(entry =>
      entry.items.map(item => ({ id: `${entry.date}-${item.cod}`, title: item.forn, date: entry.date })),
    )
    return [...imported, ...customEvents]
  }, [customEvents])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, Event[]>()
    for (const event of events) map.set(event.date, [...(map.get(event.date) ?? []), event])
    return map
  }, [events])

  const visibleEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return events
      .filter(event => !query || event.title.toLocaleLowerCase('pt-BR').includes(query))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  }, [events, search])

  const firstDay = new Date(currentDate.year, currentDate.month, 1).getDay()
  const daysInMonth = new Date(currentDate.year, currentDate.month + 1, 0).getDate()
  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : []

  function changeMonth(direction: number) {
    const next = new Date(currentDate.year, currentDate.month + direction, 1)
    setCurrentDate({ year: next.getFullYear(), month: next.getMonth() })
    setSelectedDate(null)
  }

  function saveEvent(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || !date) return
    const next = [...customEvents, { id: crypto.randomUUID(), title: title.trim(), date, custom: true }]
    setCustomEvents(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setTitle('')
    setDate('')
    setShowForm(false)
    setSelectedDate(date)
    const parsed = new Date(`${date}T12:00:00`)
    setCurrentDate({ year: parsed.getFullYear(), month: parsed.getMonth() })
  }

  function removeCustomEvent(id: string) {
    const next = customEvents.filter(event => event.id !== id)
    setCustomEvents(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Organização</p>
            <h1 className="mt-1 text-2xl font-bold">Agenda</h1>
          </div>
          <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">
            <Plus size={17} /> Novo compromisso
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <button aria-label="Mês anterior" onClick={() => changeMonth(-1)} className="rounded-lg p-2 hover:bg-zinc-100"><ChevronLeft size={20} /></button>
            <h2 className="text-lg font-bold">{MONTHS[currentDate.month]} de {currentDate.year}</h2>
            <button aria-label="Próximo mês" onClick={() => changeMonth(1)} className="rounded-lg p-2 hover:bg-zinc-100"><ChevronRight size={20} /></button>
          </div>
          <div className="grid grid-cols-7 border-b border-zinc-100 bg-zinc-50 px-2 py-2 text-center text-xs font-semibold text-zinc-500">
            {WEEKDAYS.map(day => <div key={day}>{day}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-px bg-zinc-100">
            {Array.from({ length: firstDay }).map((_, index) => <div className="min-h-24 bg-white" key={`empty-${index}`} />)}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const key = `${currentDate.year}-${String(currentDate.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const dayEvents = eventsByDate.get(key) ?? []
              const isSelected = selectedDate === key
              const isToday = key === today.toISOString().slice(0, 10)
              return <button key={key} onClick={() => setSelectedDate(isSelected ? null : key)} className={`min-h-24 bg-white p-2 text-left transition hover:bg-indigo-50 ${isSelected ? 'ring-2 ring-inset ring-indigo-500' : ''}`}>
                <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${isToday ? 'bg-indigo-600 text-white' : ''}`}>{day}</span>
                {dayEvents.length > 0 && <div className="mt-1 space-y-1">{dayEvents.slice(0, 2).map(event => <p key={event.id} className="truncate rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-800">{event.title}</p>)}{dayEvents.length > 2 && <p className="px-1 text-xs font-semibold text-indigo-600">+{dayEvents.length - 2} compromissos</p>}</div>}
              </button>
            })}
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold">{selectedDate ? formatDate(selectedDate) : 'Selecione um dia'}</h2>
            <div className="mt-4 space-y-2">
              {selectedDate && selectedEvents.length === 0 && <p className="text-sm text-zinc-500">Nenhum compromisso neste dia.</p>}
              {selectedEvents.map(event => <div key={event.id} className="flex items-start gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" /><span className="flex-1">{event.title}</span>{event.custom && <button aria-label={`Excluir ${event.title}`} onClick={() => removeCustomEvent(event.id)} className="text-zinc-400 hover:text-red-600"><Trash2 size={15} /></button>}</div>)}
            </div>
          </section>
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <label className="relative block"><Search className="pointer-events-none absolute left-3 top-2.5 text-zinc-400" size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar título" className="w-full rounded-xl border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500" /></label>
            <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
              {visibleEvents.slice(0, 100).map(event => <button key={event.id} onClick={() => { setSelectedDate(event.date); const parsed = new Date(`${event.date}T12:00:00`); setCurrentDate({ year: parsed.getFullYear(), month: parsed.getMonth() }) }} className="block w-full text-left"><p className="text-xs font-semibold text-indigo-600">{formatDate(event.date)}</p><p className="truncate text-sm text-zinc-700">{event.title}</p></button>)}
              {visibleEvents.length > 100 && <p className="text-xs text-zinc-500">Mostrando os primeiros 100 resultados.</p>}
            </div>
          </section>
        </aside>
      </div>

      {showForm && <div className="fixed inset-0 z-10 grid place-items-center bg-black/30 p-4"><form onSubmit={saveEvent} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-bold">Novo compromisso</h2><p className="mt-1 text-sm text-zinc-500">Somente título e data.</p><label className="mt-5 block text-sm font-semibold">Título<input autoFocus value={title} onChange={event => setTitle(event.target.value)} className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" /></label><label className="mt-4 block text-sm font-semibold">Data<input type="date" value={date} onChange={event => setDate(event.target.value)} className="mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2.5 font-normal outline-none focus:border-indigo-500" /></label><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100">Cancelar</button><button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Salvar</button></div></form></div>}
    </main>
  )
}
