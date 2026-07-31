declare module 'cloudflare:workers' {
  export abstract class DurableObject<Env = unknown> {
    protected readonly ctx: DurableObjectState
    protected readonly env: Env

    constructor(ctx: DurableObjectState, env: Env)
  }
}

interface DurableObjectNamespace<Instance = unknown> {
  getByName(name: string): DurableObjectStub<Instance>
}

interface DurableObjectStub<Instance = unknown> {
  fetch(request: Request): Promise<Response>
}

interface DurableObjectState {
  acceptWebSocket(socket: WebSocket): void
  getWebSockets(): WebSocket[]
  setWebSocketAutoResponse(pair: WebSocketRequestResponsePair): void
}

interface WebSocket {
  deserializeAttachment(): unknown
  serializeAttachment(value: unknown): void
}

declare class WebSocketPair {
  0: WebSocket
  1: WebSocket
}

declare class WebSocketRequestResponsePair {
  constructor(request: string, response: string)
}

interface ResponseInit {
  webSocket?: WebSocket
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void
}

interface ExportedHandler<Env> {
  fetch?: (
    request: Request,
    env: Env,
    context: ExecutionContext,
  ) => Response | Promise<Response>
}
