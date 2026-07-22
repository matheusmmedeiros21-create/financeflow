import type {
  AgendaEvent,
  AgendaEventGroup,
  CalendarDayInfo,
  EventTone,
} from './calendar-types'

export const MONTHS = [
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
] as const

export const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const

export function toDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function parseDate(date: string) {
  return new Date(`${date}T12:00:00`)
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(parseDate(date))
}

export function formatDateHeading(date: string) {
  const formatted = formatDate(date)
  return formatted.charAt(0).toLocaleUpperCase('pt-BR') + formatted.slice(1)
}

export function formatShortDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR').format(parseDate(date))
}

export function daysUntil(date: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const eventDate = parseDate(date)
  return Math.round((eventDate.getTime() - today.getTime()) / 86_400_000)
}

export function moveToNextMonth(date: string) {
  const current = parseDate(date)
  const desiredDay = current.getDate()
  const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1, 12)
  const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
  nextMonth.setDate(Math.min(desiredDay, lastDay))
  return toDateKey(nextMonth)
}

export function moveToNextOccurrence(event: AgendaEvent) {
  if (event.recurrence !== 'weekly') return moveToNextMonth(event.date)

  const nextWeek = parseDate(event.date)
  nextWeek.setDate(nextWeek.getDate() + 7)
  return toDateKey(nextWeek)
}

export function cleanTitle(title: string) {
  return title.replaceAll('&amp;', '&').trim()
}

export function getEventTone(event: AgendaEvent): EventTone {
  if (event.requestCount > 0) return 'requested'
  const days = daysUntil(event.date)
  if (days < 0) return 'overdue'
  if (days <= 3) return 'urgent'
  return 'normal'
}

export function getEventLabel(event: AgendaEvent) {
  const tone = getEventTone(event)
  if (tone === 'requested') return 'Solicitado'
  if (tone === 'overdue') return 'Vencido'
  if (tone === 'urgent') return daysUntil(event.date) === 0 ? 'Vence hoje' : 'Vence em breve'
  return 'Agendado'
}

export function groupEvents(events: AgendaEvent[]): AgendaEventGroup[] {
  const groups = new Map<string, AgendaEventGroup>()

  for (const event of events) {
    const state = event.requestCount > 0 ? 'requested' : 'scheduled'
    const key = `${event.date}::${event.title.toLocaleLowerCase('pt-BR')}::${state}`
    const existing = groups.get(key)

    if (existing) {
      existing.events.push(event)
      continue
    }

    groups.set(key, {
      key,
      title: event.title,
      date: event.date,
      events: [event],
      representative: event,
    })
  }

  return [...groups.values()]
}

export function getCalendarDays(year: number, month: number): CalendarDayInfo[] {
  const first = new Date(year, month, 1, 12)
  const start = new Date(year, month, 1 - first.getDay(), 12)
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return {
      date: toDateKey(date),
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
    }
  })
}
