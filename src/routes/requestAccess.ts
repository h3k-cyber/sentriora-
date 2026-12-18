import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

export const requestAccessRoutes = new Hono<{ Bindings: any }>()

// Validation schema matching exactly what frontend sends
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
  const log = createLogger(c.env as any)
  const body = await c.req.json()

  const result = requestAccessSchema.safeParse(body)
  if (!result.success) {
    // Detailed validation errors for debugging
    const errors = result.error.errors.map(e => ({
      path: e.path.join('.'),
      message: e.message
    }))
    log.error({}, `Validation failed: ${JSON.stringify(errors)}`)
    return c.json({ error: 'Validation failed', details: errors }, 400)
  }

  const record = {
    id: `REQ-${Date.now().toString(36).toUpperCase()}`,
    full_name: result.data.fullName,
    email: result.data.email,
    organization: result.data.company,
    role: result.data.role,
    reason: result.data.description,
    status: 'pending',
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
          'apikey': supabaseKey,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(record)
      })

      if (!dbResponse.ok) {
        const errorBody = await dbResponse.text()
        log.error({}, `Database persistence FAILED: Status ${dbResponse.status} - ${errorBody}`)
        return c.json({ error: 'Failed to store request', timestamp: new Date().toISOString() }, 500)
      }

      log.info({ requestId: record.id, email: result.data.email }, 'Beta access request persisted to database')
    } catch (dbError) {
      log.error({}, `Database exception for request ${record.id}`)
      return c.json({ error: 'Database error', timestamp: new Date().toISOString() }, 500)
    }
  } else {
    log.warn({}, 'Supabase credentials not configured - skipping database persistence')
  }

  return c.json({
    id: record.id,
    status: 'pending_review',
    createdAt: new Date().toISOString()
  }, 201)
})