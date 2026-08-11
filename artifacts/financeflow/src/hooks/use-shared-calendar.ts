import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgendaEvent, EventUpdate } from '../components/calendar/calendar-types'

const LEGACY_STORAGE_KEYS = [
  'financeflow-contas-fixas-events-v2',
  'financeflow-contas-fixas-updates-v2',
  'financeflow-contas-fixas-deleted-v2',
  'financeflow-contas-fixas-pending-sync-v1',
] as const
const SYNC_ENDPOINT = '/api/state'
const POLL_INTERVAL_MS = 1_500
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
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ operations }),
  })
  return readResponse(response)
}

function clearLegacyLocalState() {
  for (const key of LEGACY_STORAGE_KEYS) {
    localStorage.removeItem(key)
  }
}

export function useSharedCalendar() {
  const [customEvents, setCustomEvents] = useState<AgendaEvent[]>([])
  const [eventUpdates, setEventUpdates] = useState<Record<string, EventUpdate>>({})
  const [deletedEventIds, setDeletedEventIds] = useState<string[]>([])
  const [syncStatus, setSyncStatus] = useState<SharedSyncStatus>('connecting')

  const revisionRef = useRef(-1)
  const commitInFlightRef = useRef(false)
  const commitTailRef = useRef<Promise<void>>(Promise.resolve())

  const applyRemoteState = useCallback((state: SharedCalendarState) => {
    if (state.revision < revisionRef.current) return
    revisionRef.current = state.revision
    setCustomEvents(state.customEvents)
    setEventUpdates(state.eventUpdates)
    setDeletedEventIds(state.deletedEventIds)
  }, [])

  const commitSharedOperations = useCallback((operations: SharedOperation[]) => {
    if (operations.length === 0) return Promise.resolve()

    const commit = async () => {
      commitInFlightRef.current = true
      setSyncStatus('syncing')

      try {
        let latestState: SharedCalendarState | null = null
        for (let index = 0; index < operations.length; index += MAX_OPERATIONS_PER_REQUEST) {
          latestState = await postOperations(
            operations.slice(index, index + MAX_OPERATIONS_PER_REQUEST),
          )
        }
        if (latestState) applyRemoteState(latestState)
        setSyncStatus('online')
      } catch (error) {
        console.warn('FinanceFlow shared save failed', error)
        setSyncStatus('offline')
        throw error
      } finally {
        commitInFlightRef.current = false
      }
    }

    const queuedCommit = commitTailRef.current.then(commit, commit)
    commitTailRef.current = queuedCommit.catch(() => undefined)
    return queuedCommit
  }, [applyRemoteState])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const bootstrap = async () => {
      setSyncStatus('connecting')
      try {
        const remoteState = await fetchSharedState(controller.signal)
        if (cancelled) return
        applyRemoteState(remoteState)
        clearLegacyLocalState()
        setSyncStatus('online')
      } catch (error) {
        if (controller.signal.aborted || cancelled) return
        console.warn('FinanceFlow bootstrap sync failed', error)
        setSyncStatus('offline')
      }
    }

    const poll = async () => {
      if (commitInFlightRef.current) return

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
    }
  }, [applyRemoteState])

  return {
    customEvents,
    eventUpdates,
    deletedEventIds,
    commitSharedOperations,
    syncStatus,
  }
}
