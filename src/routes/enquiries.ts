import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'

type Env = {}

export const enquiryRoutes = new Hono<{ Bindings: Env }>()

// Validation schemas
const createEnquirySchema = z.object({
  contactType: z.enum(['general', 'enterprise', 'partnership', 'media', 'careers']),
  fullName: z.string().min(1).max(100),
  email: z.string().email(),
  company: z.string().max(100).optional(),
  message: z.string().min(20).max(5000),
})

// POST /api/enquiries - Create new enquiry (public)
enquiryRoutes.post('/', async (c) => {
  const log = createLogger(c.env)
  const body = await c.req.json()

  const result = createEnquirySchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  const enquiryId = `ENQ-${Date.now().toString(36).toUpperCase()}`

  return c.json({
    id: enquiryId,
    ...result.data,
    status: 'open',
    priority: result.data.contactType === 'enterprise' ? 'high' : 'medium',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messageCount: 1,
  }, 201)
})