import { Hono } from 'hono'
import { z } from 'zod'
import { createLogger } from '../utils/logger'
import type { JWTPayload } from '../types'

type Env = {}

export const metisRoutes = new Hono<{ Bindings: Env; Variables: { user: JWTPayload } }>()

// Validation schemas
const metisChatSchema = z.object({
  message: z.string().min(1).max(4000),
  projectId: z.string().optional(),
})

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['web', 'api', 'mobile', 'cloud', 'infrastructure']),
  description: z.string().max(2000).optional(),
})

// POST /api/metis/chat - Send message to METIS AI (demo)
metisRoutes.post('/chat', async (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')
  const body = await c.req.json()

  const result = metisChatSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  log.info({ userId: user.sub, projectId: result.data.projectId }, 'METIS chat')

  return c.json({
    id: `msg_${Date.now()}`,
    role: 'assistant',
    content: `Thanks for your message. I'm the METIS AI assistant (demo mode). I can help with threat modeling, finding triage, remediation guidance, compliance mapping, and report generation.`,
    timestamp: new Date().toISOString(),
    model: 'metis-demo',
    tokensUsed: Math.floor(Math.random() * 500) + 100,
  })
})

// GET /api/metis/projects - List projects
metisRoutes.get('/projects', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'List METIS projects')

  return c.json({
    projects: [
      { id: 'proj_1', name: 'Acme Web App', type: 'Web Application', findings: 12, lastActivity: '2026-01-12T10:00:00Z' },
      { id: 'proj_2', name: 'Partner Portal', type: 'Web Application', findings: 5, lastActivity: '2026-01-11T14:00:00Z' },
      { id: 'proj_3', name: 'Payment API', type: 'API / Microservices', findings: 3, lastActivity: '2026-01-10T09:00:00Z' },
      { id: 'proj_4', name: 'Mobile API v2', type: 'API / Mobile', findings: 1, lastActivity: '2026-01-08T16:00:00Z' },
    ],
  })
})

// POST /api/metis/projects - Create project
metisRoutes.post('/projects', async (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')
  const body = await c.req.json()

  const result = createProjectSchema.safeParse(body)
  if (!result.success) {
    return c.json({ error: 'Validation failed', details: result.error.errors }, 400)
  }

  log.info({ userId: user.sub, projectName: result.data.name }, 'Create METIS project')

  return c.json({
    id: `proj_${Date.now()}`,
    ...result.data,
    findings: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }, 201)
})

// GET /api/metis/findings - List findings
metisRoutes.get('/findings', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'List findings')

  return c.json({
    findings: [
      { id: 'FND-001', title: 'SQL Injection in User Search', project: 'Acme Web App', severity: 'critical', status: 'open', cvss: 9.8, discovered: '2026-01-12' },
      { id: 'FND-002', title: 'XSS in Comment Widget', project: 'Partner Portal', severity: 'high', status: 'in_review', cvss: 7.5, discovered: '2026-01-11' },
      { id: 'FND-003', title: 'Auth Bypass via JWT Confusion', project: 'Payment API', severity: 'critical', status: 'open', cvss: 9.2, discovered: '2026-01-12' },
      { id: 'FND-004', title: 'Info Disclosure in Error Handling', project: 'Mobile API v2', severity: 'medium', status: 'open', cvss: 5.3, discovered: '2026-01-10' },
      { id: 'FND-005', title: 'Rate Limit Bypass on Login', project: 'Acme Web App', severity: 'high', status: 'verified', cvss: 7.1, discovered: '2026-01-09' },
    ],
  })
})

// GET /api/metis/reports - List reports
metisRoutes.get('/reports', (c) => {
  const log = createLogger(c.env)
  const user = c.get('user')

  log.info({ userId: user.sub }, 'List reports')

  return c.json({
    reports: [
      { id: 'rpt_1', title: 'Q4 2025 Assessment Report', project: 'Acme Web App', type: 'Executive + Technical', generated: '2026-01-10', status: 'final', pages: 47 },
      { id: 'rpt_2', title: 'Payment API Threat Model', project: 'Payment API', type: 'Threat Model', generated: '2026-01-12', status: 'draft', pages: 23 },
      { id: 'rpt_3', title: 'PCI DSS Evidence Package', project: 'Payment API', type: 'Compliance', generated: '2026-01-12', status: 'draft', pages: 31 },
      { id: 'rpt_4', title: 'Monthly Security Posture', project: 'All Projects', type: 'Executive Summary', generated: '2026-01-01', status: 'final', pages: 12 },
    ],
  })
})