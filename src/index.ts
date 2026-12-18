import { Hono } from 'hono'
import { cors } from 'hono/cors'

// Routes
import { healthRoutes } from './routes/health'
import { enquiryRoutes } from './routes/enquiries'
import { customerRoutes } from './routes/customer'
import { profileRoutes } from './routes/profile'
import { metisRoutes } from './routes/metis'
import { requestAccessRoutes } from './routes/requestAccess'
import { createLogger } from './utils/logger'

type Env = {
  ENVIRONMENT?: string
  LOG_LEVEL?: string
  SUPABASE_JWKS_URL?: string
  SUPABASE_ISSUER?: string
  ALLOWED_ORIGINS?: string
  RATE_LIMIT_KV?: KVNamespace
  SUPABASE_URL?: string
  SUPABASE_SECRET_KEY?: string
}

const app = new Hono<{ Bindings: Env }>()

// Global middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
}))

// Request ID middleware
app.use('*', async (c, next) => {
  const requestId = crypto.randomUUID()
  c.header('X-Request-ID', requestId)
  await next()
})

// Health check
app.route('/health', healthRoutes)

// API routes
app.route('/api/enquiries', enquiryRoutes)
app.route('/api/request-access', requestAccessRoutes)
app.route('/api/customer', customerRoutes)
app.route('/api/profile', profileRoutes)
app.route('/api/metis', metisRoutes)

// 404 handler
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: 'The requested resource was not found',
  }, 404)
})

// Error handler
app.onError((err, c) => {
  const log = createLogger(c.env)
  log.error({}, `Unhandled error: ${String(err)}`)
  return c.json({
    error: 'Internal Server Error',
  }, 500)
})

export default app
export type { Env }