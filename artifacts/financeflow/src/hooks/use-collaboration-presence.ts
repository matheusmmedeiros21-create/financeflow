import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const PROFILE_STORAGE_KEY = 'financeflow-collaboration-profile-v1'
const PRESENCE_ENDPOINT = '/api/presence'
const REALTIME_ENDPOINT = 'wss://financeflow-realtime.matheusmmedeiros21.workers.dev/room/default'
const HEARTBEAT_INTERVAL_MS = 15_000
const POLL_INTERVAL_MS = 1_500
const FALLBACK_DELAY_MS = 1_200
const REST_CURSOR_THROTTLE_MS = 750
const REALTIME_CURSOR_THROTTLE_MS = 50
const MAX_RECONNECT_DELAY_MS = 10_000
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

export type PresenceStatus = 'connecting' | 'realtime' | 'online' | 'offline'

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

function parseParticipant(value: unknown): CollaboratorPresence | null {
  if (
    !isRecord(value) ||
    typeof value.sessionId !== 'string' ||
    typeof value.clientId !== 'string' ||
    typeof value.displayName !== 'string' ||
    typeof value.color !== 'string' ||
    typeof value.scrollRatio !== 'number' ||
    typeof value.path !== 'string' ||
    typeof value.lastSeen !== 'string' ||
    (value.cursorX !== null && typeof value.cursorX !== 'number') ||
    (value.cursorY !== null && typeof value.cursorY !== 'number')
  ) {
    return null
  }

  return {
    sessionId: value.sessionId,
    clientId: value.clientId,
    displayName: value.displayName,
    color: value.color,
    cursorX: value.cursorX,
    cursorY: value.cursorY,
    scrollRatio: value.scrollRatio,
    path: value.path,
    lastSeen: value.lastSeen,
  }
}

function parseParticipants(value: unknown): CollaboratorPresence[] {
  if (!isRecord(value) || !Array.isArray(value.participants)) {
    throw new Error('Resposta inválida da presença colaborativa')
  }

  return value.participants.flatMap(participant => {
    const parsedParticipant = parseParticipant(participant)
    return parsedParticipant ? [parsedParticipant] : []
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
    let pageHidden = false
    let socket: WebSocket | null = null
    let reconnectAttempt = 0
    let sendingRest = false
    let restSendQueued = false
    let fallbackTimer: number | null = null
    let reconnectTimer: number | null = null
    let restCursorTimer: number | null = null
    let realtimeCursorTimer: number | null = null
    let lastRestCursorPublish = 0
    let lastRealtimeCursorPublish = 0
    const controller = new AbortController()

    const isRealtimeConnected = () => socket?.readyState === WebSocket.OPEN

    const presencePayload = () => ({
      type: 'presence' as const,
      displayName: profileRef.current.displayName,
      color: profileRef.current.color,
      cursorX: cursorRef.current.cursorX,
      cursorY: cursorRef.current.cursorY,
      scrollRatio: cursorRef.current.scrollRatio,
      path: window.location.pathname,
    })

    const applyRestParticipants = (nextParticipants: CollaboratorPresence[]) => {
      if (cancelled || isRealtimeConnected()) return
      setParticipants(nextParticipants)
      setStatus('online')
    }

    const upsertRealtimeParticipant = (participant: CollaboratorPresence) => {
      if (cancelled) return
      setParticipants(currentParticipants => {
        const index = currentParticipants.findIndex(item => item.sessionId === participant.sessionId)
        if (index === -1) return [...currentParticipants, participant]
        const nextParticipants = [...currentParticipants]
        nextParticipants[index] = participant
        return nextParticipants
      })
      setStatus('realtime')
    }

    const sendRealtimePresence = () => {
      if (!isRealtimeConnected()) return false
      try {
        socket?.send(JSON.stringify(presencePayload()))
        return true
      } catch {
        return false
      }
    }

    const publishRest = async () => {
      if (isRealtimeConnected()) return
      if (sendingRest) {
        restSendQueued = true
        return
      }

      sendingRest = true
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
        applyRestParticipants(await readPresenceResponse(response))
      } catch (error) {
        if (!controller.signal.aborted && !cancelled && !isRealtimeConnected()) {
          console.warn('FinanceFlow presence update failed', error)
          setStatus('offline')
        }
      } finally {
        sendingRest = false
        if (restSendQueued && !cancelled && !isRealtimeConnected()) {
          restSendQueued = false
          window.queueMicrotask(() => void publishRest())
        }
      }
    }

    const loadRestPresence = async () => {
      if (isRealtimeConnected()) return
      try {
        const response = await fetch(PRESENCE_ENDPOINT, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        applyRestParticipants(await readPresenceResponse(response))
      } catch (error) {
        if (!controller.signal.aborted && !cancelled && !isRealtimeConnected()) {
          console.warn('FinanceFlow presence polling failed', error)
          setStatus('offline')
        }
      }
    }

    const scheduleFallback = () => {
      if (fallbackTimer !== null || isRealtimeConnected()) return
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null
        if (!isRealtimeConnected()) {
          void publishRest()
          void loadRestPresence()
        }
      }, FALLBACK_DELAY_MS)
    }

    const scheduleReconnect = () => {
      if (cancelled || reconnectTimer !== null) return
      const delay = Math.min(MAX_RECONNECT_DELAY_MS, 500 * (2 ** reconnectAttempt))
      reconnectAttempt += 1
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null
        connectRealtime()
      }, delay)
    }

    const handleRealtimeMessage = (event: MessageEvent<string>) => {
      if (event.data === 'pong') return
      try {
        const message: unknown = JSON.parse(event.data)
        if (!isRecord(message) || typeof message.type !== 'string') return

        if (message.type === 'snapshot' && Array.isArray(message.participants)) {
          setParticipants(parseParticipants(message))
          setStatus('realtime')
        } else if (message.type === 'presence') {
          const participant = parseParticipant(message.participant)
          if (participant) upsertRealtimeParticipant(participant)
        } else if (message.type === 'leave' && typeof message.sessionId === 'string') {
          setParticipants(current => current.filter(item => item.sessionId !== message.sessionId))
        }
      } catch {
        // Invalid real-time messages are ignored without affecting the fallback.
      }
    }

    function connectRealtime() {
      if (cancelled || socket?.readyState === WebSocket.CONNECTING || isRealtimeConnected()) return

      const url = new URL(REALTIME_ENDPOINT)
      const currentProfile = profileRef.current
      const currentCursor = cursorRef.current
      url.searchParams.set('sessionId', sessionIdRef.current)
      url.searchParams.set('clientId', currentProfile.clientId)
      url.searchParams.set('displayName', currentProfile.displayName)
      url.searchParams.set('color', currentProfile.color)
      url.searchParams.set('path', window.location.pathname)
      url.searchParams.set('scrollRatio', String(currentCursor.scrollRatio))
      if (currentCursor.cursorX !== null && currentCursor.cursorY !== null) {
        url.searchParams.set('cursorX', String(currentCursor.cursorX))
        url.searchParams.set('cursorY', String(currentCursor.cursorY))
      }

      const nextSocket = new WebSocket(url)
      socket = nextSocket
      nextSocket.addEventListener('open', () => {
        if (cancelled || socket !== nextSocket) return
        reconnectAttempt = 0
        restSendQueued = false
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer)
          fallbackTimer = null
        }
        setStatus('realtime')
        removeRestPresence()
        sendRealtimePresence()
      })
      nextSocket.addEventListener('message', handleRealtimeMessage)
      nextSocket.addEventListener('close', () => {
        if (socket !== nextSocket) return
        socket = null
        if (!cancelled && !pageHidden) {
          setStatus('connecting')
          scheduleFallback()
          scheduleReconnect()
        }
      })
      nextSocket.addEventListener('error', () => {
        try {
          nextSocket.close()
        } catch {
          // The close event handles reconnection.
        }
      })
      scheduleFallback()
    }

    const scheduleRestCursorPublish = () => {
      const elapsed = Date.now() - lastRestCursorPublish
      if (elapsed >= REST_CURSOR_THROTTLE_MS) {
        lastRestCursorPublish = Date.now()
        void publishRest()
        return
      }
      if (restCursorTimer !== null) return
      restCursorTimer = window.setTimeout(() => {
        restCursorTimer = null
        lastRestCursorPublish = Date.now()
        void publishRest()
      }, REST_CURSOR_THROTTLE_MS - elapsed)
    }

    const scheduleRealtimeCursorPublish = () => {
      const elapsed = performance.now() - lastRealtimeCursorPublish
      if (elapsed >= REALTIME_CURSOR_THROTTLE_MS) {
        lastRealtimeCursorPublish = performance.now()
        if (!sendRealtimePresence()) scheduleRestCursorPublish()
        return
      }
      if (realtimeCursorTimer !== null) return
      realtimeCursorTimer = window.setTimeout(() => {
        realtimeCursorTimer = null
        lastRealtimeCursorPublish = performance.now()
        if (!sendRealtimePresence()) scheduleRestCursorPublish()
      }, REALTIME_CURSOR_THROTTLE_MS - elapsed)
    }

    const publishCurrentPresence = () => {
      if (!sendRealtimePresence()) void publishRest()
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      cursorRef.current = {
        cursorX: Math.min(1, Math.max(0, event.clientX / window.innerWidth)),
        cursorY: Math.min(1, Math.max(0, event.clientY / window.innerHeight)),
        scrollRatio: getScrollRatio(),
      }
      if (isRealtimeConnected()) scheduleRealtimeCursorPublish()
      else scheduleRestCursorPublish()
    }

    const handleScroll = () => {
      cursorRef.current = {
        ...cursorRef.current,
        scrollRatio: getScrollRatio(),
      }
      if (isRealtimeConnected()) scheduleRealtimeCursorPublish()
      else scheduleRestCursorPublish()
    }

    const removeRestPresence = () => {
      void fetch(PRESENCE_ENDPOINT, {
        method: 'DELETE',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      }).catch(() => undefined)
    }

    const handlePageHide = () => {
      pageHidden = true
      try {
        socket?.close(1000, 'page hidden')
      } catch {
        // The Durable Object also removes disconnected sockets automatically.
      }
      removeRestPresence()
    }

    const handlePageShow = () => {
      if (!pageHidden || cancelled) return
      pageHidden = false
      setStatus('connecting')
      connectRealtime()
    }

    publishRef.current = publishCurrentPresence
    cursorRef.current.scrollRatio = getScrollRatio()
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('pagehide', handlePageHide)
    window.addEventListener('pageshow', handlePageShow)

    connectRealtime()
    const heartbeatTimer = window.setInterval(() => {
      if (isRealtimeConnected()) socket?.send('ping')
      else void publishRest()
    }, HEARTBEAT_INTERVAL_MS)
    const pollTimer = window.setInterval(() => {
      if (!isRealtimeConnected()) void loadRestPresence()
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(heartbeatTimer)
      window.clearInterval(pollTimer)
      for (const timer of [fallbackTimer, reconnectTimer, restCursorTimer, realtimeCursorTimer]) {
        if (timer !== null) window.clearTimeout(timer)
      }
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('pagehide', handlePageHide)
      window.removeEventListener('pageshow', handlePageShow)
      if (socket) {
        socket.onclose = null
        socket.close(1000, 'component disposed')
      }
      removeRestPresence()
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
