import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

export const requestAccessRoutes = new Hono<{ Bindings: any }>()

// Validation schema matching frontend
const requestAccessSchema = z.object({
  fullName: z.string().min(1).max(100),
  email: z.string().email(),
  company: z.string().min(1).max(100),
  role: z.string().min(1).max(100),
  teamSize: z.enum(['1', '2-5', '6-15', '16-50', '50+']),
  useCase: z.enum(['bug-bounty', 'pentesting', 'appsec', 'compliance', 'incident-response', 'other']),
  description: z.string().min(50).max(2000),
})

// POST /api/request-access - Submit beta access request
requestAccessRoutes.post('/', async (c) => {
  const log = createLogger(c.env)
  const body = await c.req.json()

  const result = requestAccessSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  const requestId = `REQ-${Date.now().toString(36).toUpperCase()}`

  const record = {
    id: requestId,
    ...result.data,
    status: 'pending_review',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }

  // Database persistence
  const env = c.env as any
  const supabaseUrl = env.SUPABASE_URL || env.supabaseUrl
  const supabaseKey = env.SUPABASE_SECRET_KEY || env.supabaseSecretKey

  if (supabaseUrl && supabaseKey) {
    try {
      const dbResponse = await fetch(`${supabaseUrl}/rest/v1/beta_requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        },
        body: JSON.stringify(record)
      })

      if (!dbResponse.ok) {
        const error = await dbResponse.json()
        log.error({}, `Database persistence failed: ${JSON.stringify(error)}`)
      } else {
        log.info({ requestId, email: result.data.email }, 'Beta access request persisted to database')
      }
    } catch (dbError) {
      log.error({}, `Database exception: ${String(dbError)}`)
    }
  } else {
    log.warn({}, 'Supabase credentials not configured - skipping database persistence')
  }

  // Return success - never expose credentials or internal details
  return c.json({
    id: requestId,
    status: 'pending_review',
    createdAt: new Date().toISOString()
  }, 201)
})