import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const PROFILE_STORAGE_KEY = 'financeflow-collaboration-profile-v1'
const PRESENCE_ENDPOINT = '/api/presence'
const HEARTBEAT_INTERVAL_MS = 5_000
const POLL_INTERVAL_MS = 1_500
const CURSOR_THROTTLE_MS = 750
const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{8,100}$/

const PRESENCE_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#ea580c',
  '#0891b2',
  '#059669',
  '#4f46e5',
  '#be123c',
] as const

export type PresenceStatus = 'connecting' | 'online' | 'offline'

export type PresenceProfile = {
  clientId: string
  displayName: string
  color: string
}

export type CollaboratorPresence = PresenceProfile & {
  sessionId: string
  cursorX: number | null
  cursorY: number | null
  scrollRatio: number
  path: string
  lastSeen: string
}

type CursorPosition = {
  cursorX: number | null
  cursorY: number | null
  scrollRatio: number
}

function createToken() {
  return crypto.randomUUID().replaceAll('-', '')
}

function hashToken(value: string) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0
  }
  return Math.abs(hash)
}

function createProfile(): PresenceProfile {
  const clientId = createToken()
  const suffix = String((hashToken(clientId) % 900) + 100)
  return {
    clientId,
    displayName: `Visitante ${suffix}`,
    color: PRESENCE_COLORS[hashToken(clientId) % PRESENCE_COLORS.length],
  }
}

function readProfile() {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!saved) return createProfile()
    const value: unknown = JSON.parse(saved)
    if (
      typeof value === 'object' &&
      value !== null &&
      'clientId' in value &&
      typeof value.clientId === 'string' &&
      TOKEN_PATTERN.test(value.clientId) &&
      'displayName' in value &&
      typeof value.displayName === 'string' &&
      value.displayName.trim().length > 0 &&
      'color' in value &&
      typeof value.color === 'string' &&
      /^#[0-9a-f]{6}$/i.test(value.color)
    ) {
      return {
        clientId: value.clientId,
        displayName: value.displayName.trim().slice(0, 40),
        color: value.color,
      }
    }
  } catch {
    // A new anonymous profile is safer than blocking the calendar.
  }
  return createProfile()
}

function getScrollRatio() {
  const maximumScroll = document.documentElement.scrollHeight - window.innerHeight
  return maximumScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maximumScroll)) : 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseParticipants(value: unknown): CollaboratorPresence[] {
  if (!isRecord(value) || !Array.isArray(value.participants)) {
    throw new Error('Resposta inválida da presença colaborativa')
  }

  return value.participants.flatMap(participant => {
    if (
      !isRecord(participant) ||
      typeof participant.sessionId !== 'string' ||
      typeof participant.clientId !== 'string' ||
      typeof participant.displayName !== 'string' ||
      typeof participant.color !== 'string' ||
      typeof participant.scrollRatio !== 'number' ||
      typeof participant.path !== 'string' ||
      typeof participant.lastSeen !== 'string' ||
      (participant.cursorX !== null && typeof participant.cursorX !== 'number') ||
      (participant.cursorY !== null && typeof participant.cursorY !== 'number')
    ) {
      return []
    }

    return [{
      sessionId: participant.sessionId,
      clientId: participant.clientId,
      displayName: participant.displayName,
      color: participant.color,
      cursorX: participant.cursorX,
      cursorY: participant.cursorY,
      scrollRatio: participant.scrollRatio,
      path: participant.path,
      lastSeen: participant.lastSeen,
    }]
  })
}

async function readPresenceResponse(response: Response) {
  const body: unknown = await response.json()
  if (!response.ok) throw new Error('Presença colaborativa indisponível')
  return parseParticipants(body)
}

export function useCollaborationPresence() {
  const [profile, setProfile] = useState<PresenceProfile>(readProfile)
  const [participants, setParticipants] = useState<CollaboratorPresence[]>([])
  const [status, setStatus] = useState<PresenceStatus>('connecting')
  const sessionIdRef = useRef(createToken())
  const profileRef = useRef(profile)
  const publishRef = useRef<() => void>(() => undefined)
  const cursorRef = useRef<CursorPosition>({
    cursorX: null,
    cursorY: null,
    scrollRatio: 0,
  })

  useEffect(() => {
    profileRef.current = profile
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  }, [profile])

  useEffect(() => {
    let cancelled = false
    let sending = false
    let sendQueued = false
    let cursorTimer: number | null = null
    let lastCursorPublish = 0
    const controller = new AbortController()

    const applyParticipants = (nextParticipants: CollaboratorPresence[]) => {
      if (!cancelled) {
        setParticipants(nextParticipants)
        setStatus('online')
      }
    }

    const publish = async () => {
      if (sending) {
        sendQueued = true
        return
      }

      sending = true
      const currentProfile = profileRef.current
      const currentCursor = cursorRef.current
      try {
        const response = await fetch(PRESENCE_ENDPOINT, {
          method: 'POST',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            clientId: currentProfile.clientId,
            displayName: currentProfile.displayName,
            color: currentProfile.color,
            cursorX: currentCursor.cursorX,
            cursorY: currentCursor.cursorY,
            scrollRatio: currentCursor.scrollRatio,
            path: window.location.pathname,
          }),
          signal: controller.signal,
        })
        applyParticipants(await readPresenceResponse(response))
      } catch (error) {
        if (!controller.signal.aborted && !cancelled) {
          console.warn('FinanceFlow presence update failed', error)
          setStatus('offline')
        }
      } finally {
        sending = false
        if (sendQueued && !cancelled) {
          sendQueued = false
          window.queueMicrotask(() => void publish())
        }
      }
    }

    const loadPresence = async () => {
      try {
        const response = await fetch(PRESENCE_ENDPOINT, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        applyParticipants(await readPresenceResponse(response))
      } catch (error) {
        if (!controller.signal.aborted && !cancelled) {
          console.warn('FinanceFlow presence polling failed', error)
          setStatus('offline')
        }
      }
    }

    const scheduleCursorPublish = () => {
      const elapsed = Date.now() - lastCursorPublish
      if (elapsed >= CURSOR_THROTTLE_MS) {
        lastCursorPublish = Date.now()
        void publish()
        return
      }
      if (cursorTimer !== null) return
      cursorTimer = window.setTimeout(() => {
        cursorTimer = null
        lastCursorPublish = Date.now()
        void publish()
      }, CURSOR_THROTTLE_MS - elapsed)
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      cursorRef.current = {
        cursorX: Math.min(1, Math.max(0, event.clientX / window.innerWidth)),
        cursorY: Math.min(1, Math.max(0, event.clientY / window.innerHeight)),
        scrollRatio: getScrollRatio(),
      }
      scheduleCursorPublish()
    }

    const handleScroll = () => {
      cursorRef.current = {
        ...cursorRef.current,
        scrollRatio: getScrollRatio(),
      }
      scheduleCursorPublish()
    }

    const removePresence = () => {
      void fetch(PRESENCE_ENDPOINT, {
        method: 'DELETE',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      }).catch(() => undefined)
    }

    publishRef.current = () => void publish()
    cursorRef.current.scrollRatio = getScrollRatio()
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('pagehide', removePresence)

    void publish()
    const heartbeatTimer = window.setInterval(() => void publish(), HEARTBEAT_INTERVAL_MS)
    const pollTimer = window.setInterval(() => void loadPresence(), POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(heartbeatTimer)
      window.clearInterval(pollTimer)
      if (cursorTimer !== null) window.clearTimeout(cursorTimer)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('pagehide', removePresence)
      removePresence()
    }
  }, [])

  const updateDisplayName = useCallback((displayName: string) => {
    const trimmedName = displayName.trim().slice(0, 40)
    if (!trimmedName) return
    const nextProfile = { ...profileRef.current, displayName: trimmedName }
    profileRef.current = nextProfile
    setProfile(nextProfile)
    window.queueMicrotask(() => publishRef.current())
  }, [])

  const collaborators = useMemo(
    () => participants.filter(participant => participant.sessionId !== sessionIdRef.current),
    [participants],
  )

  return {
    collaborators,
    participants,
    profile,
    sessionId: sessionIdRef.current,
    status,
    updateDisplayName,
  }
}
