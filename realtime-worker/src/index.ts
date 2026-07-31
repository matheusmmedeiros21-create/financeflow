import { DurableObject } from 'cloudflare:workers'

interface Env {
  ROOMS: DurableObjectNamespace<FinanceFlowRoom>
}

type Participant = {
  sessionId: string
  clientId: string
  displayName: string
  color: string
  cursorX: number | null
  cursorY: number | null
  scrollRatio: number
  path: string
  lastSeen: string
}

type PresenceUpdate = {
  type: 'presence'
  displayName: string
  color: string
  cursorX: number | null
  cursorY: number | null
  scrollRatio: number
  path: string
}

const MAX_CONNECTIONS = 30
const MAX_MESSAGE_LENGTH = 1_200
const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{8,100}$/
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

function isAllowedOrigin(origin: string | null) {
  if (!origin) return false
  try {
    const url = new URL(origin)
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return url.protocol === 'http:' || url.protocol === 'https:'
    }
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'financeflow-bwa.pages.dev' ||
        url.hostname.endsWith('.financeflow-bwa.pages.dev'))
    )
  } catch {
    return false
  }
}

function isUnitNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}

function parseNullableUnitNumber(value: string | null) {
  if (value === null || value === '') return null
  const parsed = Number(value)
  return isUnitNumber(parsed) ? parsed : null
}

function parseInitialParticipant(url: URL): Participant | null {
  const sessionId = url.searchParams.get('sessionId') ?? ''
  const clientId = url.searchParams.get('clientId') ?? ''
  const displayName = (url.searchParams.get('displayName') ?? '').trim()
  const color = url.searchParams.get('color') ?? ''
  const path = url.searchParams.get('path') ?? '/'

  if (
    !TOKEN_PATTERN.test(sessionId) ||
    !TOKEN_PATTERN.test(clientId) ||
    displayName.length === 0 ||
    displayName.length > 40 ||
    !COLOR_PATTERN.test(color) ||
    path.length === 0 ||
    path.length > 200 ||
    !path.startsWith('/')
  ) {
    return null
  }

  return {
    sessionId,
    clientId,
    displayName,
    color: color.toLowerCase(),
    cursorX: parseNullableUnitNumber(url.searchParams.get('cursorX')),
    cursorY: parseNullableUnitNumber(url.searchParams.get('cursorY')),
    scrollRatio: parseNullableUnitNumber(url.searchParams.get('scrollRatio')) ?? 0,
    path,
    lastSeen: new Date().toISOString(),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parsePresenceUpdate(value: unknown): PresenceUpdate | null {
  if (!isRecord(value) || value.type !== 'presence') return null
  const displayName = typeof value.displayName === 'string' ? value.displayName.trim() : ''
  const path = typeof value.path === 'string' ? value.path : ''
  const cursorIsNull = value.cursorX === null && value.cursorY === null
  const cursorIsValid = isUnitNumber(value.cursorX) && isUnitNumber(value.cursorY)

  if (
    displayName.length === 0 ||
    displayName.length > 40 ||
    typeof value.color !== 'string' ||
    !COLOR_PATTERN.test(value.color) ||
    (!cursorIsNull && !cursorIsValid) ||
    !isUnitNumber(value.scrollRatio) ||
    path.length === 0 ||
    path.length > 200 ||
    !path.startsWith('/')
  ) {
    return null
  }

  return {
    type: 'presence',
    displayName,
    color: value.color.toLowerCase(),
    cursorX: cursorIsNull ? null : Number(value.cursorX),
    cursorY: cursorIsNull ? null : Number(value.cursorY),
    scrollRatio: value.scrollRatio,
    path,
  }
}

export class FinanceFlowRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  private getParticipants() {
    return this.ctx.getWebSockets().flatMap(socket => {
      const participant = socket.deserializeAttachment() as Participant | null
      return participant ? [participant] : []
    })
  }

  private broadcast(message: unknown, excludedSocket?: WebSocket) {
    const serializedMessage = JSON.stringify(message)
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === excludedSocket) continue
      try {
        socket.send(serializedMessage)
      } catch {
        // Closed sockets are removed by the runtime and the close handler.
      }
    }
  }

  async fetch(request: Request) {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return jsonResponse({ error: 'WebSocket obrigatório.' }, 426)
    }
    if (!isAllowedOrigin(request.headers.get('Origin'))) {
      return jsonResponse({ error: 'Origem não autorizada.' }, 403)
    }
    if (this.ctx.getWebSockets().length >= MAX_CONNECTIONS) {
      return jsonResponse({ error: 'Sala colaborativa cheia.' }, 429)
    }

    const participant = parseInitialParticipant(new URL(request.url))
    if (!participant) {
      return jsonResponse({ error: 'Participante inválido.' }, 400)
    }

    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket]
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment(participant)
    server.send(JSON.stringify({ type: 'snapshot', participants: this.getParticipants() }))
    this.broadcast({ type: 'presence', participant }, server)

    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (typeof message !== 'string' || message.length > MAX_MESSAGE_LENGTH) return
    if (message === 'ping') return

    try {
      const update = parsePresenceUpdate(JSON.parse(message))
      const previous = socket.deserializeAttachment() as Participant | null
      if (!update || !previous) return

      const participant: Participant = {
        ...previous,
        displayName: update.displayName,
        color: update.color,
        cursorX: update.cursorX,
        cursorY: update.cursorY,
        scrollRatio: update.scrollRatio,
        path: update.path,
        lastSeen: new Date().toISOString(),
      }
      socket.serializeAttachment(participant)
      this.broadcast({ type: 'presence', participant }, socket)
    } catch {
      // Invalid client messages are ignored without affecting the room.
    }
  }

  async webSocketClose(socket: WebSocket) {
    const participant = socket.deserializeAttachment() as Participant | null
    if (participant) {
      this.broadcast({ type: 'leave', sessionId: participant.sessionId }, socket)
    }
  }

  async webSocketError(socket: WebSocket) {
    const participant = socket.deserializeAttachment() as Participant | null
    if (participant) {
      this.broadcast({ type: 'leave', sessionId: participant.sessionId }, socket)
    }
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/health') {
      return jsonResponse({ status: 'ok', transport: 'websocket' })
    }
    if (url.pathname !== '/room/default') {
      return jsonResponse({ error: 'Rota não encontrada.' }, 404)
    }
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return jsonResponse({ error: 'WebSocket obrigatório.' }, 426)
    }
    if (!isAllowedOrigin(request.headers.get('Origin'))) {
      return jsonResponse({ error: 'Origem não autorizada.' }, 403)
    }

    return env.ROOMS.getByName('default').fetch(request)
  },
} satisfies ExportedHandler<Env>
