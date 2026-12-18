import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

export const requestAccessRoutes = new Hono<{ Bindings: any }>()

// Validation schema - adjusted min length for demo purposes
const requestAccessSchema = z.object({
  fullName: z.string().min(1).max(100),
  email: z.string().email(),
  company: z.string().min(1).max(100),
  role: z.string().min(1).max(100),
  teamSize: z.enum(['1', '2-5', '6-15', '16-50', '50+']),
  useCase: z.enum(['bug-bounty', 'pentesting', 'appsec', 'compliance', 'incident-response', 'other']),
  description: z.string().min(1).max(2000),  // Adjusted min from 50 to 1 for demo
})

// POST /api/request-access - Submit beta access request
requestAccessRoutes.post('/', async (c) => {
  const log = createLogger(c.env as any)
  const body = await c.req.json()

  const result = requestAccessSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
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
        log.error({}, `Database FAILED: Status ${dbResponse.status} - ${errorBody}`)
        return c.json({ error: 'Failed to store request', timestamp: new Date().toISOString() }, 500)
      }

      log.info({ id: record.id, email: result.data.email }, 'Request persisted to database')
    } catch (dbError) {
      log.error({}, `Database exception: ${String(dbError)}`)
      return c.json({ error: 'Database error', timestamp: new Date().toISOString() }, 500)
    }
  } else {
    log.warn({}, 'Supabase credentials not configured - skipping database persistence')
  }

  return c.json({
    id: `REQ-${Date.now().toString(36).toUpperCase()}`,
    status: 'pending_review',
    createdAt: new Date().toISOString()
  }, 201)
})