import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

type Environment = {
  DATABASE_URL?: string
}

type PagesContext = {
  request: Request
  env: Environment
}

type PresenceInput = {
  sessionId: string
  clientId: string
  displayName: string
  color: string
  cursorX: number | null
  cursorY: number | null
  scrollRatio: number
  path: string
}

type PresenceRow = {
  session_id: string
  client_id: string
  display_name: string
  color: string
  cursor_x: number | string | null
  cursor_y: number | string | null
  scroll_ratio: number | string
  path: string
  last_seen: string | Date
}

const WORKSPACE_KEY = 'default'
const PRESENCE_TTL_SECONDS = 30
const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{8,100}$/
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i

let schemaReady: Promise<void> | null = null

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  })
}

function getSql(env: Environment) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  return neon(env.DATABASE_URL)
}

function ensureSchema(sql: NeonQueryFunction<false, false>) {
  if (!schemaReady) {
    schemaReady = sql
      .transaction([
        sql`
          CREATE TABLE IF NOT EXISTS financeflow_presence (
            workspace_key TEXT NOT NULL,
            session_id TEXT NOT NULL,
            client_id TEXT NOT NULL,
            display_name TEXT NOT NULL,
            color TEXT NOT NULL,
            cursor_x DOUBLE PRECISION,
            cursor_y DOUBLE PRECISION,
            scroll_ratio DOUBLE PRECISION NOT NULL DEFAULT 0,
            path TEXT NOT NULL DEFAULT '/',
            last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (workspace_key, session_id)
          )
        `,
        sql`
          CREATE INDEX IF NOT EXISTS financeflow_presence_last_seen_idx
          ON financeflow_presence (workspace_key, last_seen DESC)
        `,
      ])
      .then(() => undefined)
      .catch(error => {
        schemaReady = null
        throw error
      })
  }

  return schemaReady
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUnitNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}

function parsePresence(value: unknown): PresenceInput | null {
  if (!isRecord(value)) return null

  const displayName = typeof value.displayName === 'string' ? value.displayName.trim() : ''
  const path = typeof value.path === 'string' ? value.path.trim() : ''
  const hasCursor = value.cursorX !== null && value.cursorY !== null

  if (
    typeof value.sessionId !== 'string' ||
    !TOKEN_PATTERN.test(value.sessionId) ||
    typeof value.clientId !== 'string' ||
    !TOKEN_PATTERN.test(value.clientId) ||
    displayName.length === 0 ||
    displayName.length > 40 ||
    typeof value.color !== 'string' ||
    !COLOR_PATTERN.test(value.color) ||
    !isUnitNumber(value.scrollRatio) ||
    path.length === 0 ||
    path.length > 200 ||
    !path.startsWith('/') ||
    (hasCursor && (!isUnitNumber(value.cursorX) || !isUnitNumber(value.cursorY))) ||
    (!hasCursor && (value.cursorX !== null || value.cursorY !== null))
  ) {
    return null
  }

  return {
    sessionId: value.sessionId,
    clientId: value.clientId,
    displayName,
    color: value.color.toLowerCase(),
    cursorX: hasCursor ? Number(value.cursorX) : null,
    cursorY: hasCursor ? Number(value.cursorY) : null,
    scrollRatio: value.scrollRatio,
    path,
  }
}

async function loadPresence(sql: NeonQueryFunction<false, false>) {
  const rows = await sql`
    SELECT
      session_id,
      client_id,
      display_name,
      color,
      cursor_x,
      cursor_y,
      scroll_ratio,
      path,
      last_seen
    FROM financeflow_presence
    WHERE workspace_key = ${WORKSPACE_KEY}
      AND last_seen >= NOW() - (${PRESENCE_TTL_SECONDS} * INTERVAL '1 second')
    ORDER BY last_seen DESC
    LIMIT 30
  ` as PresenceRow[]

  return rows.map(row => ({
    sessionId: row.session_id,
    clientId: row.client_id,
    displayName: row.display_name,
    color: row.color,
    cursorX: row.cursor_x === null ? null : Number(row.cursor_x),
    cursorY: row.cursor_y === null ? null : Number(row.cursor_y),
    scrollRatio: Number(row.scroll_ratio),
    path: row.path,
    lastSeen: new Date(row.last_seen).toISOString(),
  }))
}

export async function onRequestGet({ env }: PagesContext) {
  try {
    const sql = getSql(env)
    await ensureSchema(sql)
    return jsonResponse({ participants: await loadPresence(sql) })
  } catch (error) {
    console.error('Failed to load FinanceFlow presence', error)
    return jsonResponse({ error: 'Não foi possível carregar as pessoas online.' }, 503)
  }
}

export async function onRequestPost({ request, env }: PagesContext) {
  try {
    const presence = parsePresence(await request.json())
    if (!presence) {
      return jsonResponse({ error: 'Presença inválida.' }, 400)
    }

    const sql = getSql(env)
    await ensureSchema(sql)
    await sql.transaction([
      sql`
        INSERT INTO financeflow_presence (
          workspace_key,
          session_id,
          client_id,
          display_name,
          color,
          cursor_x,
          cursor_y,
          scroll_ratio,
          path,
          last_seen
        )
        VALUES (
          ${WORKSPACE_KEY},
          ${presence.sessionId},
          ${presence.clientId},
          ${presence.displayName},
          ${presence.color},
          ${presence.cursorX},
          ${presence.cursorY},
          ${presence.scrollRatio},
          ${presence.path},
          NOW()
        )
        ON CONFLICT (workspace_key, session_id)
        DO UPDATE SET
          client_id = EXCLUDED.client_id,
          display_name = EXCLUDED.display_name,
          color = EXCLUDED.color,
          cursor_x = COALESCE(EXCLUDED.cursor_x, financeflow_presence.cursor_x),
          cursor_y = COALESCE(EXCLUDED.cursor_y, financeflow_presence.cursor_y),
          scroll_ratio = EXCLUDED.scroll_ratio,
          path = EXCLUDED.path,
          last_seen = NOW()
      `,
      sql`
        DELETE FROM financeflow_presence
        WHERE workspace_key = ${WORKSPACE_KEY}
          AND last_seen < NOW() - (${PRESENCE_TTL_SECONDS} * INTERVAL '1 second')
      `,
    ])

    return jsonResponse({ participants: await loadPresence(sql) })
  } catch (error) {
    console.error('Failed to update FinanceFlow presence', error)
    return jsonResponse({ error: 'Não foi possível atualizar sua presença.' }, 503)
  }
}

export async function onRequestDelete({ request, env }: PagesContext) {
  try {
    const value: unknown = await request.json()
    if (!isRecord(value) || typeof value.sessionId !== 'string' || !TOKEN_PATTERN.test(value.sessionId)) {
      return jsonResponse({ error: 'Sessão inválida.' }, 400)
    }

    const sql = getSql(env)
    await ensureSchema(sql)
    await sql`
      DELETE FROM financeflow_presence
      WHERE workspace_key = ${WORKSPACE_KEY} AND session_id = ${value.sessionId}
    `
    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('Failed to remove FinanceFlow presence', error)
    return jsonResponse({ error: 'Não foi possível encerrar sua presença.' }, 503)
  }
}
