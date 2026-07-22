export type AgendaEvent = {
  id: string
  title: string
  date: string
  originalDate: string
  custom?: boolean
  requestCount: number
}

export type EventUpdate = {
  date: string
  requestCount: number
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
