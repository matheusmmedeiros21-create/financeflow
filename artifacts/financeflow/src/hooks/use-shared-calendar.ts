import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgendaEvent, EventUpdate } from '../components/calendar/calendar-types'

const EVENTS_STORAGE_KEY = 'financeflow-contas-fixas-events-v2'
const UPDATES_STORAGE_KEY = 'financeflow-contas-fixas-updates-v2'
const DELETED_STORAGE_KEY = 'financeflow-contas-fixas-deleted-v2'
const PENDING_OPERATIONS_STORAGE_KEY = 'financeflow-contas-fixas-pending-sync-v1'
const SYNC_ENDPOINT = '/api/state'
const POLL_INTERVAL_MS = 3_000
const RETRY_INTERVAL_MS = 3_000
const MAX_OPERATIONS_PER_REQUEST = 100

export type SharedSyncStatus = 'connecting' | 'online' | 'syncing' | 'offline'

export type SharedOperation =
  | { type: 'upsert_update'; id: string; data: EventUpdate }
  | { type: 'delete_update'; id: string }
  | { type: 'upsert_custom'; id: string; data: AgendaEvent }
  | { type: 'delete_custom'; id: string }
  | { type: 'set_deleted'; id: string; deleted: boolean }

type SharedCalendarState = {
  customEvents: AgendaEvent[]
  eventUpdates: Record<string, EventUpdate>
  deletedEventIds: string[]
  revision: number
  updatedAt: string | null
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseSharedState(value: unknown): SharedCalendarState {
  if (
    !isRecord(value) ||
    !Array.isArray(value.customEvents) ||
    !isRecord(value.eventUpdates) ||
    !Array.isArray(value.deletedEventIds) ||
    !value.deletedEventIds.every(id => typeof id === 'string') ||
    typeof value.revision !== 'number'
  ) {
    throw new Error('Resposta inválida da sincronização')
  }

  return {
    customEvents: value.customEvents as AgendaEvent[],
    eventUpdates: value.eventUpdates as Record<string, EventUpdate>,
    deletedEventIds: value.deletedEventIds,
    revision: value.revision,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null,
  }
}

async function readResponse(response: Response) {
  const body: unknown = await response.json()
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === 'string'
      ? body.error
      : 'O calendário compartilhado está indisponível.'
    throw new Error(message)
  }

  return parseSharedState(body)
}

async function fetchSharedState(signal?: AbortSignal) {
  const response = await fetch(SYNC_ENDPOINT, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal,
  })
  return readResponse(response)
}

async function postOperations(operations: SharedOperation[]) {
  const response = await fetch(SYNC_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ operations }),
  })
  return readResponse(response)
}

function isRemoteStateEmpty(state: SharedCalendarState) {
  return (
    state.revision === 0 &&
    state.customEvents.length === 0 &&
    Object.keys(state.eventUpdates).length === 0 &&
    state.deletedEventIds.length === 0
  )
}

function buildSeedOperations(
  customEvents: AgendaEvent[],
  eventUpdates: Record<string, EventUpdate>,
  deletedEventIds: string[],
): SharedOperation[] {
  return [
    ...customEvents.map(event => ({
      type: 'upsert_custom' as const,
      id: event.id,
      data: event,
    })),
    ...Object.entries(eventUpdates).map(([id, data]) => ({
      type: 'upsert_update' as const,
      id,
      data,
    })),
    ...deletedEventIds.map(id => ({
      type: 'set_deleted' as const,
      id,
      deleted: true,
    })),
  ]
}

function persistPendingOperations(operations: SharedOperation[]) {
  localStorage.setItem(PENDING_OPERATIONS_STORAGE_KEY, JSON.stringify(operations))
}

export function useSharedCalendar() {
  const [customEvents, setCustomEvents] = useState<AgendaEvent[]>(() =>
    readStorage<AgendaEvent[]>(EVENTS_STORAGE_KEY, []),
  )
  const [eventUpdates, setEventUpdates] = useState<Record<string, EventUpdate>>(() =>
    readStorage<Record<string, EventUpdate>>(UPDATES_STORAGE_KEY, {}),
  )
  const [deletedEventIds, setDeletedEventIds] = useState<string[]>(() =>
    readStorage<string[]>(DELETED_STORAGE_KEY, []),
  )
  const [syncStatus, setSyncStatus] = useState<SharedSyncStatus>('connecting')

  const customEventsRef = useRef(customEvents)
  const eventUpdatesRef = useRef(eventUpdates)
  const deletedEventIdsRef = useRef(deletedEventIds)
  const revisionRef = useRef(-1)
  const pendingOperationsRef = useRef<SharedOperation[]>(
    readStorage<SharedOperation[]>(PENDING_OPERATIONS_STORAGE_KEY, []),
  )
  const processingRef = useRef(false)
  const retryTimerRef = useRef<number | null>(null)

  useEffect(() => {
    customEventsRef.current = customEvents
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(customEvents))
  }, [customEvents])

  useEffect(() => {
    eventUpdatesRef.current = eventUpdates
    localStorage.setItem(UPDATES_STORAGE_KEY, JSON.stringify(eventUpdates))
  }, [eventUpdates])

  useEffect(() => {
    deletedEventIdsRef.current = deletedEventIds
    localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(deletedEventIds))
  }, [deletedEventIds])

  const applyRemoteState = useCallback((state: SharedCalendarState) => {
    revisionRef.current = state.revision
    setCustomEvents(state.customEvents)
    setEventUpdates(state.eventUpdates)
    setDeletedEventIds(state.deletedEventIds)
  }, [])

  const flushOperations = useCallback(async () => {
    if (processingRef.current || pendingOperationsRef.current.length === 0) return

    processingRef.current = true
    setSyncStatus('syncing')

    try {
      let latestState: SharedCalendarState | null = null
      while (pendingOperationsRef.current.length > 0) {
        const batch = pendingOperationsRef.current.slice(0, MAX_OPERATIONS_PER_REQUEST)
        latestState = await postOperations(batch)
        pendingOperationsRef.current.splice(0, batch.length)
        persistPendingOperations(pendingOperationsRef.current)
        revisionRef.current = latestState.revision
      }

      if (latestState) applyRemoteState(latestState)
      setSyncStatus('online')
    } catch (error) {
      console.warn('FinanceFlow sync failed', error)
      setSyncStatus('offline')
      if (retryTimerRef.current === null) {
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null
          void flushOperations()
        }, RETRY_INTERVAL_MS)
      }
    } finally {
      processingRef.current = false
      if (pendingOperationsRef.current.length > 0 && retryTimerRef.current === null) {
        window.queueMicrotask(() => void flushOperations())
      }
    }
  }, [applyRemoteState])

  const queueSharedOperations = useCallback((operations: SharedOperation[]) => {
    if (operations.length === 0) return
    pendingOperationsRef.current.push(...operations)
    persistPendingOperations(pendingOperationsRef.current)
    void flushOperations()
  }, [flushOperations])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const bootstrap = async () => {
      setSyncStatus('connecting')
      try {
        let remoteState = await fetchSharedState(controller.signal)
        if (cancelled) return

        if (isRemoteStateEmpty(remoteState)) {
          const seedOperations = buildSeedOperations(
            customEventsRef.current,
            eventUpdatesRef.current,
            deletedEventIdsRef.current,
          )
          for (let index = 0; index < seedOperations.length; index += MAX_OPERATIONS_PER_REQUEST) {
            remoteState = await postOperations(
              seedOperations.slice(index, index + MAX_OPERATIONS_PER_REQUEST),
            )
          }
        }

        if (cancelled) return
        if (pendingOperationsRef.current.length === 0) {
          applyRemoteState(remoteState)
        } else {
          revisionRef.current = remoteState.revision
        }
        setSyncStatus('online')
        void flushOperations()
      } catch (error) {
        if (controller.signal.aborted) return
        console.warn('FinanceFlow bootstrap sync failed', error)
        setSyncStatus('offline')
        void flushOperations()
      }
    }

    const poll = async () => {
      if (processingRef.current || pendingOperationsRef.current.length > 0) return

      try {
        const remoteState = await fetchSharedState()
        if (cancelled) return
        if (remoteState.revision !== revisionRef.current) {
          applyRemoteState(remoteState)
        }
        setSyncStatus('online')
      } catch (error) {
        if (cancelled) return
        console.warn('FinanceFlow polling failed', error)
        setSyncStatus('offline')
      }
    }

    void bootstrap()
    const pollTimer = window.setInterval(() => void poll(), POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(pollTimer)
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current)
        retryTimerRef.current = null
      }
    }
  }, [applyRemoteState, flushOperations])

  return {
    customEvents,
    eventUpdates,
    deletedEventIds,
    setCustomEvents,
    setEventUpdates,
    setDeletedEventIds,
    queueSharedOperations,
    syncStatus,
  }
}
