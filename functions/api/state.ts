import {
  neon,
  type NeonQueryFunction,
  type NeonQueryPromise,
} from '@neondatabase/serverless'

type Environment = {
  DATABASE_URL?: string
}

type PagesContext = {
  request: Request
  env: Environment
}

type EventUpdate = {
  title?: string
  date?: string
  requested?: boolean
  requestCount?: number
}

type AgendaEvent = {
  id: string
  title: string
  date: string
  originalDate: string
  custom?: boolean
  recurrence?: 'monthly' | 'weekly'
  requested?: boolean
  requestCount: number
}

type SharedOperation =
  | { type: 'upsert_update'; id: string; data: EventUpdate }
  | { type: 'delete_update'; id: string }
  | { type: 'upsert_custom'; id: string; data: AgendaEvent }
  | { type: 'delete_custom'; id: string }
  | { type: 'set_deleted'; id: string; deleted: boolean }

type DataRow = {
  event_id: string
  data: unknown
}

type RevisionRow = {
  revision: string | number
  updated_at: string | Date
}

const WORKSPACE_KEY = 'default'
const MAX_OPERATIONS = 100
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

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
          CREATE TABLE IF NOT EXISTS financeflow_meta (
            workspace_key TEXT PRIMARY KEY,
            revision BIGINT NOT NULL DEFAULT 0,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          )
        `,
        sql`
          CREATE TABLE IF NOT EXISTS financeflow_event_updates (
            workspace_key TEXT NOT NULL,
            event_id TEXT NOT NULL,
            data JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (workspace_key, event_id)
          )
        `,
        sql`
          CREATE TABLE IF NOT EXISTS financeflow_custom_events (
            workspace_key TEXT NOT NULL,
            event_id TEXT NOT NULL,
            data JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (workspace_key, event_id)
          )
        `,
        sql`
          CREATE TABLE IF NOT EXISTS financeflow_deleted_events (
            workspace_key TEXT NOT NULL,
            event_id TEXT NOT NULL,
            deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (workspace_key, event_id)
          )
        `,
        sql`
          INSERT INTO financeflow_meta (workspace_key)
          VALUES (${WORKSPACE_KEY})
          ON CONFLICT (workspace_key) DO NOTHING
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

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200
}

function isValidOptionalDate(value: unknown) {
  return value === undefined || (typeof value === 'string' && DATE_PATTERN.test(value))
}

function isValidUpdate(value: unknown): value is EventUpdate {
  if (!isRecord(value)) return false

  return (
    (value.title === undefined ||
      (typeof value.title === 'string' && value.title.trim().length > 0 && value.title.length <= 300)) &&
    isValidOptionalDate(value.date) &&
    (value.requested === undefined || typeof value.requested === 'boolean') &&
    (value.requestCount === undefined ||
      (Number.isInteger(value.requestCount) && Number(value.requestCount) >= 0))
  )
}

function isValidEvent(value: unknown, id: string): value is AgendaEvent {
  if (!isRecord(value)) return false

  return (
    value.id === id &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 300 &&
    typeof value.date === 'string' &&
    DATE_PATTERN.test(value.date) &&
    typeof value.originalDate === 'string' &&
    DATE_PATTERN.test(value.originalDate) &&
    (value.custom === undefined || typeof value.custom === 'boolean') &&
    (value.recurrence === undefined || value.recurrence === 'monthly' || value.recurrence === 'weekly') &&
    (value.requested === undefined || typeof value.requested === 'boolean') &&
    Number.isInteger(value.requestCount) &&
    Number(value.requestCount) >= 0
  )
}

function parseOperations(value: unknown): SharedOperation[] | null {
  if (!isRecord(value) || !Array.isArray(value.operations)) return null
  if (value.operations.length === 0 || value.operations.length > MAX_OPERATIONS) return null

  const operations: SharedOperation[] = []
  for (const candidate of value.operations) {
    if (!isRecord(candidate) || !isValidId(candidate.id) || typeof candidate.type !== 'string') {
      return null
    }

    if (candidate.type === 'upsert_update' && isValidUpdate(candidate.data)) {
      operations.push({ type: candidate.type, id: candidate.id, data: candidate.data })
    } else if (candidate.type === 'delete_update') {
      operations.push({ type: candidate.type, id: candidate.id })
    } else if (candidate.type === 'upsert_custom' && isValidEvent(candidate.data, candidate.id)) {
      operations.push({ type: candidate.type, id: candidate.id, data: candidate.data })
    } else if (candidate.type === 'delete_custom') {
      operations.push({ type: candidate.type, id: candidate.id })
    } else if (candidate.type === 'set_deleted' && typeof candidate.deleted === 'boolean') {
      operations.push({ type: candidate.type, id: candidate.id, deleted: candidate.deleted })
    } else {
      return null
    }
  }

  return operations
}

async function loadState(sql: NeonQueryFunction<false, false>) {
  const [updateRows, customRows, deletedRows, revisionRows] = await Promise.all([
    sql`
      SELECT event_id, data
      FROM financeflow_event_updates
      WHERE workspace_key = ${WORKSPACE_KEY}
    `,
    sql`
      SELECT event_id, data
      FROM financeflow_custom_events
      WHERE workspace_key = ${WORKSPACE_KEY}
    `,
    sql`
      SELECT event_id
      FROM financeflow_deleted_events
      WHERE workspace_key = ${WORKSPACE_KEY}
      ORDER BY event_id
    `,
    sql`
      SELECT revision, updated_at
      FROM financeflow_meta
      WHERE workspace_key = ${WORKSPACE_KEY}
    `,
  ])

  const eventUpdates = Object.fromEntries(
    (updateRows as DataRow[]).map(row => [row.event_id, row.data]),
  )
  const customEvents = (customRows as DataRow[]).map(row => row.data)
  const deletedEventIds = (deletedRows as Array<{ event_id: string }>).map(row => row.event_id)
  const revision = (revisionRows as RevisionRow[])[0]

  return {
    customEvents,
    eventUpdates,
    deletedEventIds,
    revision: Number(revision?.revision ?? 0),
    updatedAt: revision?.updated_at ? new Date(revision.updated_at).toISOString() : null,
  }
}

function operationQuery(
  sql: NeonQueryFunction<false, false>,
  operation: SharedOperation,
): NeonQueryPromise<false, false> {
  switch (operation.type) {
    case 'upsert_update':
      return sql`
        INSERT INTO financeflow_event_updates (workspace_key, event_id, data, updated_at)
        VALUES (${WORKSPACE_KEY}, ${operation.id}, CAST(${JSON.stringify(operation.data)} AS JSONB), NOW())
        ON CONFLICT (workspace_key, event_id)
        DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `
    case 'delete_update':
      return sql`
        DELETE FROM financeflow_event_updates
        WHERE workspace_key = ${WORKSPACE_KEY} AND event_id = ${operation.id}
      `
    case 'upsert_custom':
      return sql`
        INSERT INTO financeflow_custom_events (workspace_key, event_id, data, updated_at)
        VALUES (${WORKSPACE_KEY}, ${operation.id}, CAST(${JSON.stringify(operation.data)} AS JSONB), NOW())
        ON CONFLICT (workspace_key, event_id)
        DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `
    case 'delete_custom':
      return sql`
        DELETE FROM financeflow_custom_events
        WHERE workspace_key = ${WORKSPACE_KEY} AND event_id = ${operation.id}
      `
    case 'set_deleted':
      return operation.deleted
        ? sql`
            INSERT INTO financeflow_deleted_events (workspace_key, event_id, deleted_at)
            VALUES (${WORKSPACE_KEY}, ${operation.id}, NOW())
            ON CONFLICT (workspace_key, event_id)
            DO UPDATE SET deleted_at = NOW()
          `
        : sql`
            DELETE FROM financeflow_deleted_events
            WHERE workspace_key = ${WORKSPACE_KEY} AND event_id = ${operation.id}
          `
  }
}

export async function onRequestGet({ env }: PagesContext) {
  try {
    const sql = getSql(env)
    await ensureSchema(sql)
    return jsonResponse(await loadState(sql))
  } catch (error) {
    console.error('Failed to load shared FinanceFlow state', error)
    return jsonResponse({ error: 'Não foi possível carregar o calendário compartilhado.' }, 503)
  }
}

export async function onRequestPost({ request, env }: PagesContext) {
  try {
    const operations = parseOperations(await request.json())
    if (!operations) {
      return jsonResponse({ error: 'Operação inválida.' }, 400)
    }

    const sql = getSql(env)
    await ensureSchema(sql)

    const queries = operations.map(operation => operationQuery(sql, operation))
    queries.push(sql`
      UPDATE financeflow_meta
      SET revision = revision + 1, updated_at = NOW()
      WHERE workspace_key = ${WORKSPACE_KEY}
    `)
    await sql.transaction(queries)

    return jsonResponse(await loadState(sql))
  } catch (error) {
    console.error('Failed to update shared FinanceFlow state', error)
    return jsonResponse({ error: 'Não foi possível salvar a alteração compartilhada.' }, 503)
  }
}
