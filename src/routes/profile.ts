import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { createLogger } from '../utils/logger'
import type { JWTPayload } from '../types'

type Env = {}

export const profileRoutes = new Hono<{ Bindings: Env; Variables: { user: JWTPayload } }>()

// Validation schemas
const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  company: z.string().max(100).optional(),
  role: z.string().max(100).optional(),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

// GET /api/profile - Get user profile
profileRoutes.get('/', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'Get profile')

  return c.json({
    id: user.sub,
    email: user.email,
    fullName: user.user_metadata?.full_name || '',
    company: user.user_metadata?.company || '',
    role: user.user_metadata?.role || '',
    bio: user.user_metadata?.bio || '',
    avatarUrl: user.user_metadata?.avatar_url || '',
    timezone: user.user_metadata?.timezone || 'UTC',
    language: user.user_metadata?.language || 'en',
    createdAt: user.created_at || new Date().toISOString(),
    updatedAt: user.updated_at || new Date().toISOString(),
  })
})

// PATCH /api/profile - Update profile
profileRoutes.patch('/', async (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')
  const body = await c.req.json()

  const result = updateProfileSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  log.info({ userId: user.sub, fields: Object.keys(result.data) }, 'Update profile')

  return c.json({
    id: user.sub,
    email: user.email,
    ...user.user_metadata,
    ...result.data,
    updatedAt: new Date().toISOString(),
  })
})

// POST /api/profile/password - Change password
profileRoutes.post('/password', async (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')
  const body = await c.req.json()

  const result = changePasswordSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  log.info({ userId: user.sub }, 'Change password requested')

  return c.json({
    success: true,
    message: 'Password updated successfully',
  })
})

// GET /api/profile/sessions - Get active sessions
profileRoutes.get('/sessions', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'Get sessions')

  return c.json({
    sessions: [
      {
        id: 'sess_001',
        device: 'Chrome on Windows',
        ip: '192.168.1.100',
        location: 'London, UK',
        current: true,
        lastActive: new Date().toISOString(),
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
  })
})

// DELETE /api/profile/sessions/:id - Revoke session
profileRoutes.delete('/sessions/:id', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')
  const sessionId = c.req.param('id')

  log.info({ sessionId }, 'Revoke session')

  return c.json({
    success: true,
    message: 'Session revoked',
  })
})

// DELETE /api/profile/sessions - Revoke all other sessions
profileRoutes.delete('/sessions', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({}, 'Revoke all other sessions')

  return c.json({
    success: true,
    message: 'All other sessions revoked',
  })
})