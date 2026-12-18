import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

export const enquiryRoutes = new Hono<{ Bindings: any }>()

// Validation schema matching exactly what frontend sends
const createEnquirySchema = z.object({
  contactType: z.enum(['general', 'enterprise', 'partnership', 'media', 'careers']),
  fullName: z.string().min(1).max(100),
  email: z.string().email(),
  company: z.string().max(100).optional(),
  message: z.string().min(20).max(5000),
})

// POST /api/enquiries - Create new enquiry (public)
enquiryRoutes.post('/', async (c) => {
  const log = createLogger(c.env as any)
  const body = await c.req.json()

  const result = createEnquirySchema.safeParse(body)
  if (!result.success) {
    // Detailed validation errors for debugging
    const errors = result.error.errors.map(e => ({
      path: e.path.join('.'),
      message: e.message
    }))
    log.error({}, `Validation failed: ${JSON.stringify(errors)}`)
    return c.json({ error: 'Validation failed', details: errors }, 400)
  }

  const enquiryId = `ENQ-${Date.now().toString(36).toUpperCase()}`

  const record = {
    id: enquiryId,
    full_name: result.data.fullName,
    email: result.data.email,
    organization: result.data.company,
    reason: result.data.message,
    status: 'open',
    priority: result.data.contactType === 'enterprise' ? 'high' : 'medium',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }

  // Database persistence (optional - table may not exist)
  const env = c.env as any
  const supabaseUrl = env.SUPABASE_URL || env.supabaseUrl
  const supabaseKey = env.SUPABASE_SECRET_KEY || env.supabaseSecretKey

  if (supabaseUrl && supabaseKey) {
    try {
      const dbResponse = await fetch(`${supabaseUrl}/rest/v1/enquiries`, {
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
        const errorText = await dbResponse.text()
        if (errorText.includes('does not exist')) {
          log.warn({}, `Enquiries table does not exist - skipping persistence`)
        } else {
          log.error({}, `Database persistence FAILED: Status ${dbResponse.status} - ${errorText}`)
          return c.json({ error: 'Failed to store enquiry', timestamp: new Date().toISOString() }, 500)
        }
      } else {
        log.info({ enquiryId, email: result.data.email }, 'Enquiry persisted to database')
      }
    } catch (dbError) {
      log.error({}, `Database exception for enquiry ${enquiryId}`)
      return c.json({ error: 'Database error', timestamp: new Date().toISOString() }, 500)
    }
  } else {
    log.warn({}, 'Supabase credentials not configured - skipping database persistence')
  }

  return c.json({
    id: enquiryId,
    ...result.data,
    status: 'open',
    priority: result.data.contactType === 'enterprise' ? 'high' : 'medium',
    createdAt: new Date().toISOString()
  }, 201)
})