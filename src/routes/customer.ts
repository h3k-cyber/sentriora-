import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { createLogger } from '../utils/logger'
import type { JWTPayload } from '../types'

type Env = {}

export const customerRoutes = new Hono<{ Bindings: Env; Variables: { user: JWTPayload } }>()

// GET /api/customer/me - Get current customer info
customerRoutes.get('/me', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'Get current customer')

  return c.json({
    id: user.sub,
    email: user.email,
    role: user.role || 'customer',
    createdAt: user.created_at || new Date().toISOString(),
  })
})

// GET /api/customer/subscription - Get subscription info
customerRoutes.get('/subscription', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'Get subscription')

  return c.json({
    plan: 'professional',
    status: 'active',
    currentPeriodStart: '2026-01-15T00:00:00Z',
    currentPeriodEnd: '2026-02-15T00:00:00Z',
    cancelAtPeriodEnd: false,
    usage: {
      seats: { used: 3, limit: 10 },
      projects: { used: 7, limit: -1 },
      aiCredits: { used: 47, limit: 500 },
      integrations: { used: 2, limit: 5 },
    },
  })
})

// GET /api/customer/invoices - Get billing history
customerRoutes.get('/invoices', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'Get invoices')

  return c.json({
    invoices: [
      { id: 'inv_001', amount: 29900, currency: 'USD', status: 'paid', date: '2026-01-15', description: 'Professional Plan - January 2026' },
      { id: 'inv_002', amount: 29900, currency: 'USD', status: 'paid', date: '2025-12-15', description: 'Professional Plan - December 2025' },
      { id: 'inv_003', amount: 29900, currency: 'USD', status: 'paid', date: '2025-11-15', description: 'Professional Plan - November 2025' },
      { id: 'inv_004', amount: 29900, currency: 'USD', status: 'paid', date: '2025-10-15', description: 'Professional Plan - October 2025' },
    ],
  })
})