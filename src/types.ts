import { Hono } from 'hono'

interface JWTPayload {
  sub: string
  email: string
  role?: string
  [key: string]: any
}

declare module 'hono' {
  interface ContextVariableMap {
    user: JWTPayload
    requestId: string
  }
}

export type { JWTPayload }