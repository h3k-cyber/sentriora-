import { Hono } from 'hono'

type Env = {}

export const healthRoutes = new Hono<{ Bindings: Env }>()

healthRoutes.get('/', (c) => {
  return c.json({
    status: 'healthy',
    service: 'sentriora-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: (c.env as any)?.ENVIRONMENT || 'development',
  })
})

healthRoutes.get('/ready', (c) => {
  return c.json({
    status: 'ready',
    service: 'sentriora-backend',
    timestamp: new Date().toISOString(),
  })
})