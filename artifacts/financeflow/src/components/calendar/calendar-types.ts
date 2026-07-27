export type AgendaEvent = {
  id: string
  title: string
  date: string
  originalDate: string
  custom?: boolean
  recurrence?: 'monthly' | 'weekly'
  requested?: boolean
  requestCount: number
}

export type AgendaEventGroup = {
  key: string
  title: string
  date: string
  events: AgendaEvent[]
  representative: AgendaEvent
}

export type EventUpdate = {
  title?: string
  date?: string
  requested?: boolean
  requestCount?: number
}

export type CalendarView = {
  year: number
  month: number
}

export type CalendarDayInfo = {
  date: string
  day: number
  isCurrentMonth: boolean
  isWeekend: boolean
}

export type EventTone = 'overdue' | 'urgent' | 'normal' | 'requested'
