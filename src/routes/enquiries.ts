import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

export const enquiryRoutes = new Hono<{ Bindings: any }>()

// Validation schema for general enquiries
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
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  const enquiryId = `ENQ-${Date.now().toString(36).toUpperCase()}`

  const record = {
    id: enquiryId,
    ...result.data,
    status: 'open',
    priority: result.data.contactType === 'enterprise' ? 'high' : 'medium',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }

  // Database persistence (optional - requires SUPABASE credentials)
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
          'apikey': supabaseKey
        },
        body: JSON.stringify(record)
      })

      if (!dbResponse.ok) {
        const error = await dbResponse.json()
        log.error({}, `Database persistence failed: ${JSON.stringify(error)}`)
      } else {
        log.info({ enquiryId, email: result.data.email }, 'Enquiry persisted to database')
      }
    } catch (dbError) {
      log.error({}, `Database exception: ${String(dbError)}`)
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