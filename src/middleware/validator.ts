import { MiddlewareHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z, ZodSchema } from 'zod'
import { createLogger } from '../utils/logger'

type Env = {}

export const requestValidator = <T extends ZodSchema>(schema: T) => {
  return async (c: any, next: any) => {
    const log = createLogger(c.env)
    const requestId = c.get('requestId')

    try {
      const contentType = c.req.header('Content-Type') || ''
      let body: any

      if (contentType.includes('application/json')) {
        body = await c.req.json()
      } else if (contentType.includes('application/x-www-form-urlencoded')) {
        body = await c.req.parseBody()
      } else {
        body = {}
      }

      const result = schema.safeParse(body)

      if (!result.success) {
        const errors = result.error.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message,
        }))
        log.warn({ requestId, errors }, 'Validation failed')
        throw new HTTPException(400, { message: 'Validation failed', cause: errors })
      }

      c.set('validatedBody', result.data)
      await next()
    } catch (err) {
      if (err instanceof HTTPException) throw err
      log.error({ requestId, err: String(err) }, 'Validation error')
      throw new HTTPException(400, { message: 'Invalid request body' })
    }
  }
}

// Common validation schemas
export const schemas = {
  // Customer enquiries
  createEnquiry: z.object({
    contactType: z.enum(['general', 'enterprise', 'partnership', 'media', 'careers']),
    fullName: z.string().min(1).max(100),
    email: z.string().email(),
    company: z.string().max(100).optional(),
    message: z.string().min(20).max(5000),
  }),

  // Customer profile updates
  updateProfile: z.object({
    fullName: z.string().min(1).max(100).optional(),
    company: z.string().max(100).optional(),
    role: z.string().max(100).optional(),
    bio: z.string().max(500).optional(),
    timezone: z.string().optional(),
    language: z.string().optional(),
  }),

  // Password change
  changePassword: z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
    confirmPassword: z.string(),
  }).refine(data => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }),

  // METIS demo chat
  metisChat: z.object({
    message: z.string().min(1).max(4000),
    projectId: z.string().optional(),
    context: z.record(z.any()).optional(),
  }),

  // Request access
  requestAccess: z.object({
    fullName: z.string().min(1).max(100),
    email: z.string().email(),
    company: z.string().min(1).max(100),
    role: z.string().min(1).max(100),
    teamSize: z.enum(['1', '2-5', '6-15', '16-50', '50+']),
    useCase: z.enum(['bug-bounty', 'pentesting', 'appsec', 'compliance', 'incident-response', 'other']),
    description: z.string().min(50).max(2000),
  }),
}
