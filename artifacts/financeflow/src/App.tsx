import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AGENDA_DATA, PENDING_ACCOUNTS } from './agendaData'
import { CalendarGrid } from './components/calendar/CalendarGrid'
import { CalendarHeader } from './components/calendar/CalendarHeader'
import { CalendarSearch } from './components/calendar/CalendarSearch'
import { CalendarSummary } from './components/calendar/CalendarSummary'
import { DayDetailsPanel } from './components/calendar/DayDetailsPanel'
import { EventAttachmentsModal } from './components/calendar/EventAttachmentsModal'
import { EventEditModal } from './components/calendar/EventEditModal'
import { EventFormModal } from './components/calendar/EventFormModal'
import { MobileAgenda } from './components/calendar/MobileAgenda'
import { PendingAccounts } from './components/calendar/PendingAccounts'
import { UpcomingAlerts } from './components/calendar/UpcomingAlerts'
import {
  EventAttachment,
  getAllAttachmentsMap,
} from './components/calendar/attachment-storage'
import {
  cleanTitle,
  daysUntil,
  groupEvents,
  moveToNextOccurrence,
  parseDate,
  toDateKey,
} from './components/calendar/calendar-utils'
import type {
  AgendaEvent,
  CalendarView,
  EventUpdate,
} from './components/calendar/calendar-types'
import {
  useSharedCalendar,
  type SharedOperation,
} from './hooks/use-shared-calendar'
import type { PendingAccount } from './agendaData'

const pendingEventId = (accountId: string) => `pending-${accountId}`

export default function App() {
  const today = new Date()
  const todayKey = toDateKey(today)
  const [view, setView] = useState<CalendarView>({
    year: today.getFullYear(),
    month: today.getMonth(),
  })
  const [selectedDate, setSelectedDate] = useState<string | null>(todayKey)
  const [search, setSearch] = useState('')
  const {
    customEvents,
    eventUpdates,
    deletedEventIds,
    setCustomEvents,
    setEventUpdates,
    setDeletedEventIds,
    queueSharedOperations,
    syncStatus,
  } = useSharedCalendar()
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, EventAttachment[]>>({})
  const [attachmentTargetEvent, setAttachmentTargetEvent] = useState<AgendaEvent | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingEvents, setEditingEvents] = useState<AgendaEvent[] | null>(null)
  const [editingPendingAccount, setEditingPendingAccount] = useState<PendingAccount | null>(null)
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  const notifiedEvents = useRef(new Set<string>())

  const refreshAttachments = useCallback(() => {
    getAllAttachmentsMap().then(setAttachmentsMap).catch(console.error)
  }, [])

  useEffect(() => {
    refreshAttachments()
  }, [refreshAttachments])

  const events = useMemo<AgendaEvent[]>(() => {
    const deletedSet = new Set(deletedEventIds)

    const imported: AgendaEvent[] = Object.values(AGENDA_DATA).flatMap(entry => {
      const list: AgendaEvent[] = []
      for (const item of entry.items) {
        const id = `fixed-${item.cod}`
        const baseId = `fixed-${item.cod.split('-').slice(0, 2).join('-')}`
        if (deletedSet.has(id) || deletedSet.has(baseId)) continue
        const update = eventUpdates[id] ?? eventUpdates[baseId]
        const requestCount = update?.requestCount ?? 0
        list.push({
          id,
          title: update?.title ?? cleanTitle(item.forn),
          date: update?.date ?? entry.date,
          originalDate: entry.date,
          recurrence: item.recurrence,
          requested: update?.requested ?? (requestCount > 0),
          requestCount,
        })
      }
      return list
    })

    const customized = customEvents
      .filter(event => !deletedSet.has(event.id))
      .map(event => {
        const update = eventUpdates[event.id]
        const requestCount = update?.requestCount ?? event.requestCount ?? 0
        return {
          ...event,
          title: update?.title ?? event.title,
          date: update?.date ?? event.date,
          requested: update?.requested ?? event.requested ?? (requestCount > 0),
          requestCount,
        }
      })

    return [...imported, ...customized]
  }, [customEvents, eventUpdates, deletedEventIds])

  const pendingAccounts = useMemo(() => {
    const scheduledIds = new Set(customEvents.map(event => event.id))
    return PENDING_ACCOUNTS.filter(account => !scheduledIds.has(pendingEventId(account.id)))
  }, [customEvents])

  const pendingEventToEdit = useMemo<AgendaEvent[]>(
    () =>
      editingPendingAccount
        ? [{
            id: pendingEventId(editingPendingAccount.id),
            title: editingPendingAccount.title,
            date: '',
            originalDate: '',
            custom: true,
            recurrence: 'monthly',
            requestCount: 0,
          }]
        : [],
    [editingPendingAccount],
  )

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>()
    for (const event of events) {
      map.set(event.date, [...(map.get(event.date) ?? []), event])
    }
    return map
  }, [events])

  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, '0')}`
  const monthEvents = useMemo(
    () => events.filter(event => event.date.startsWith(monthPrefix)),
    [events, monthPrefix],
  )
  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : []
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
  const searchResults = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    if (!query) return []
    return events
      .filter(event => event.title.toLocaleLowerCase('pt-BR').includes(query))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  }, [events, search])

  const summary = useMemo(
    () => ({
      monthCount: monthEvents.length,
      todayCount: eventsByDate.get(todayKey)?.length ?? 0,
      upcomingCount: events.filter(event => {
        const days = daysUntil(event.date)
        return days >= 0 && days <= 7
      }).length,
      pendingCount: pendingAccounts.length,
    }),
    [events, eventsByDate, monthEvents.length, pendingAccounts.length, todayKey],
  )

  useEffect(() => {
    if (notificationPermission !== 'granted') return

    const notifyUpcomingEvents = () => {
      for (const group of groupEvents(upcomingEvents)) {
        const event = group.representative
        const days = daysUntil(event.date)
        const key = group.key
        if (notifiedEvents.current.has(key)) continue
        const when = days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${days} dias`
        const count = group.events.length > 1 ? ` · ${group.events.length} registros` : ''
        new Notification('Vencimento próximo', { body: `${event.title} — ${when}${count}` })
        notifiedEvents.current.add(key)
      }
    }

    notifyUpcomingEvents()
    const timer = window.setInterval(notifyUpcomingEvents, 60 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [notificationPermission, upcomingEvents])

  function openDate(date: string) {
    const parsed = parseDate(date)
    setSelectedDate(date)
    setView({ year: parsed.getFullYear(), month: parsed.getMonth() })
  }

  function changeMonth(direction: number) {
    const next = new Date(view.year, view.month + direction, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
    setSelectedDate(null)
  }

  function goToday() {
    setView({ year: today.getFullYear(), month: today.getMonth() })
    setSelectedDate(todayKey)
  }

  function openNewEvent() {
    setShowForm(true)
  }

  async function enableNotifications() {
    if (!('Notification' in window)) return
    setNotificationPermission(await Notification.requestPermission())
  }

  function markAsRequested(eventsToMove: AgendaEvent[]) {
    const firstEvent = eventsToMove[0]
    if (!firstEvent) return

    const nextDate = moveToNextOccurrence(firstEvent)
    const nextUpdates = { ...eventUpdates }
    const operations: SharedOperation[] = []
    for (const event of eventsToMove) {
      const update: EventUpdate = {
        ...nextUpdates[event.id],
        date: nextDate,
        requested: true,
        requestCount: event.requestCount + 1,
      }
      nextUpdates[event.id] = update
      operations.push({ type: 'upsert_update', id: event.id, data: update })
    }
    setEventUpdates(nextUpdates)
    queueSharedOperations(operations)
    openDate(nextDate)
  }

  function toggleRequested(eventsToToggle: AgendaEvent[]) {
    const requested = eventsToToggle.some(event => !event.requested)
    const nextUpdates = { ...eventUpdates }
    const operations: SharedOperation[] = []
    for (const event of eventsToToggle) {
      const update: EventUpdate = {
        ...nextUpdates[event.id],
        requested,
      }
      nextUpdates[event.id] = update
      operations.push({ type: 'upsert_update', id: event.id, data: update })
    }
    setEventUpdates(nextUpdates)
    queueSharedOperations(operations)
  }

  function restoreOriginalDate(eventsToRestore: AgendaEvent[]) {
    const firstEvent = eventsToRestore[0]
    if (!firstEvent) return

    const nextUpdates = { ...eventUpdates }
    const operations: SharedOperation[] = []
    for (const event of eventsToRestore) {
      const editedTitle = nextUpdates[event.id]?.title
      if (editedTitle) {
        const update = { title: editedTitle }
        nextUpdates[event.id] = update
        operations.push({ type: 'upsert_update', id: event.id, data: update })
      } else {
        delete nextUpdates[event.id]
        operations.push({ type: 'delete_update', id: event.id })
      }
    }
    setEventUpdates(nextUpdates)
    queueSharedOperations(operations)
    openDate(firstEvent.originalDate)
  }

  function saveEvent(input: { title: string; date: string }) {
    const nextEvent: AgendaEvent = {
      id: crypto.randomUUID(),
      title: input.title,
      date: input.date,
      originalDate: input.date,
      custom: true,
      requestCount: 0,
    }
    const nextEvents = [...customEvents, nextEvent]
    setCustomEvents(nextEvents)
    queueSharedOperations([{ type: 'upsert_custom', id: nextEvent.id, data: nextEvent }])
    setShowForm(false)
    openDate(nextEvent.date)
  }

  function saveEditedEvents(input: { title: string; date: string }) {
    if (!editingEvents?.length) return

    const nextUpdates = { ...eventUpdates }
    const operations: SharedOperation[] = []
    for (const event of editingEvents) {
      const update: EventUpdate = {
        ...nextUpdates[event.id],
        title: input.title,
        date: input.date,
        requested: event.requested,
        requestCount: event.requestCount,
      }
      nextUpdates[event.id] = update
      operations.push({ type: 'upsert_update', id: event.id, data: update })
    }
    setEventUpdates(nextUpdates)
    queueSharedOperations(operations)
    setEditingEvents(null)
    openDate(input.date)
  }

  function savePendingAccount(input: { title: string; date: string }) {
    if (!editingPendingAccount) return

    const id = pendingEventId(editingPendingAccount.id)
    const scheduledEvent: AgendaEvent = {
      id,
      title: input.title,
      date: input.date,
      originalDate: input.date,
      custom: true,
      recurrence: 'monthly',
      requestCount: 0,
    }
    const nextEvents = [
      ...customEvents.filter(event => event.id !== id),
      scheduledEvent,
    ]
    const nextDeletedIds = deletedEventIds.filter(deletedId => deletedId !== id)
    setCustomEvents(nextEvents)
    setDeletedEventIds(nextDeletedIds)
    queueSharedOperations([
      { type: 'upsert_custom', id, data: scheduledEvent },
      { type: 'set_deleted', id, deleted: false },
    ])
    setEditingPendingAccount(null)
    openDate(input.date)
  }

  function deleteEvents(eventsToRemove: AgendaEvent[]) {
    const idsToRemove = eventsToRemove.map(event => event.id)
    const idsSet = new Set(idsToRemove)

    const nextEvents = customEvents.filter(item => !idsSet.has(item.id))
    const nextDeletedIds = Array.from(new Set([...deletedEventIds, ...idsToRemove]))

    const nextUpdates = { ...eventUpdates }
    for (const event of eventsToRemove) {
      delete nextUpdates[event.id]
    }

    setCustomEvents(nextEvents)
    setDeletedEventIds(nextDeletedIds)
    setEventUpdates(nextUpdates)
    queueSharedOperations(eventsToRemove.flatMap<SharedOperation>(event => [
      { type: 'delete_custom', id: event.id },
      { type: 'delete_update', id: event.id },
      { type: 'set_deleted', id: event.id, deleted: true },
    ]))
    setEditingEvents(null)
  }

  return (
    <main className="min-h-screen bg-slate-100/70 text-slate-900">
      <CalendarHeader
        view={view}
        syncStatus={syncStatus}
        onChangeMonth={changeMonth}
        onToday={goToday}
        onNewEvent={openNewEvent}
      />

      <div className="mx-auto max-w-[1480px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <CalendarSummary {...summary} />
        <PendingAccounts accounts={pendingAccounts} onEdit={setEditingPendingAccount} />
        <UpcomingAlerts
          events={upcomingEvents}
          notificationPermission={notificationPermission}
          onEnableNotifications={enableNotifications}
          onSelectDate={openDate}
        />
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-3">
            <CalendarSearch
              query={search}
              events={searchResults}
              onQueryChange={setSearch}
              onSelectDate={openDate}
            />
            <CalendarGrid
              view={view}
              eventsByDate={eventsByDate}
              selectedDate={selectedDate}
              today={todayKey}
              onSelectDate={openDate}
            />
            <MobileAgenda view={view} eventsByDate={eventsByDate} onSelectDate={openDate} />
          </div>
          <DayDetailsPanel
            key={selectedDate ?? 'empty'}
            selectedDate={selectedDate}
            events={selectedEvents}
            attachmentsMap={attachmentsMap}
            onEdit={setEditingEvents}
            onToggleRequested={toggleRequested}
            onMoveToNextMonth={markAsRequested}
            onRestoreDate={restoreOriginalDate}
            onDelete={deleteEvents}
            onManageAttachments={setAttachmentTargetEvent}
          />
        </div>
      </div>

      {showForm && (
        <EventFormModal
          key={selectedDate ?? todayKey}
          open={showForm}
          defaultDate={selectedDate ?? todayKey}
          onOpenChange={setShowForm}
          onSave={saveEvent}
        />
      )}

      {editingEvents && (
        <EventEditModal
          key={editingEvents.map(event => event.id).join('-')}
          open
          events={editingEvents}
          onOpenChange={open => {
            if (!open) setEditingEvents(null)
          }}
          onSave={saveEditedEvents}
          onDelete={() => deleteEvents(editingEvents)}
        />
      )}

      {editingPendingAccount && (
        <EventEditModal
          key={editingPendingAccount.id}
          open
          events={pendingEventToEdit}
          onOpenChange={open => {
            if (!open) setEditingPendingAccount(null)
          }}
          onSave={savePendingAccount}
        />
      )}

      {attachmentTargetEvent && (
        <EventAttachmentsModal
          key={attachmentTargetEvent.id}
          open
          event={attachmentTargetEvent}
          onOpenChange={open => {
            if (!open) setAttachmentTargetEvent(null)
          }}
          onAttachmentsChanged={refreshAttachments}
        />
      )}
    </main>
  )
}
