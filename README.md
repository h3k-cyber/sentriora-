# Sentriora Backend

Cloudflare Workers API for Sentriora — Customer management, enquiries, and METIS demo endpoints.

## Tech Stack

- **Runtime**: Cloudflare Workers
- **Framework**: Hono
- **Language**: TypeScript
- **Validation**: Zod
- **Authentication**: Supabase JWT verification (JWKS)
- **Rate Limiting**: Cloudflare KV
- **Testing**: Vitest

## Project Structure

```
sentriora-backend/
├── src/
│   ├── index.ts              # Hono app entry point
│   ├── middleware/
│   │   ├── auth.ts           # JWT authentication
│   │   ├── rateLimit.ts      # KV-based rate limiting
│   │   └── validator.ts      # Zod request validation
│   ├── routes/
│   │   ├── health.ts         # Health checks
│   │   ├── customer.ts       # Customer account operations
│   │   ├── profile.ts        # Profile management
│   │   ├── enquiries.ts      # Contact enquiries
│   │   └── metis.ts          # METIS demo endpoints
│   └── utils/
│       ├── logger.ts         # Structured logging
│       └── jwt.ts            # Supabase JWT verification
├── tests/
│   └── api.test.ts           # API tests
├── package.json
├── wrangler.jsonc            # Cloudflare Workers config
├── .env.example
└── tsconfig.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Cloudflare account with Workers enabled
- Cloudflare KV namespace for rate limiting
- Supabase project (for JWT verification)

### Installation

```bash
cd sentriora-backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `ENVIRONMENT` | `development` or `production` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, `error` |
| `SUPABASE_JWKS_URL` | Supabase JWKS endpoint for JWT verification |
| `SUPABASE_ISSUER` | Supabase issuer URL |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins |
| `RATE_LIMIT_REQUESTS` | Max requests per window (default: 100) |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms (default: 60000) |

### Wrangler Configuration

Update `wrangler.jsonc` with your Cloudflare resources:

```jsonc
{
  "kv_namespaces": [
    {
      "binding": "RATE_LIMIT_KV",
      "id": "your-kv-namespace-id",
      "preview_id": "your-preview-kv-namespace-id"
    }
  ]
}
```

Create KV namespace:
```bash
wrangler kv:namespace create RATE_LIMIT_KV
wrangler kv:namespace create RATE_LIMIT_KV --preview
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local development server |
| `npm run deploy` | Deploy to Cloudflare Workers |
| `npm run test` | Run tests |
| `npm run typecheck` | TypeScript type checking |
| `npm run lint` | Run ESLint |

## API Endpoints

### Health
- `GET /health` — Basic health check
- `GET /health/ready` — Readiness check

### Enquiries (Public)
- `POST /api/enquiries` — Create new enquiry
- `GET /api/enquiries` — List user enquiries (auth required)
- `GET /api/enquiries/:id` — Get enquiry details (auth required)
- `POST /api/enquiries/:id/messages` — Add message (auth required)

### Customer (Auth Required)
- `GET /api/customer/me` — Get current customer
- `GET /api/customer/subscription` — Get subscription info
- `GET /api/customer/invoices` — Get billing history

### Profile (Auth Required)
- `GET /api/profile` — Get user profile
- `PATCH /api/profile` — Update profile
- `POST /api/profile/password` — Change password
- `GET /api/profile/sessions` — List active sessions
- `DELETE /api/profile/sessions/:id` — Revoke session
- `DELETE /api/profile/sessions` — Revoke all other sessions

### METIS Demo (Auth Required)
- `POST /api/metis/chat` — Send message to METIS AI
- `GET /api/metis/projects` — List projects
- `POST /api/metis/projects` — Create project
- `GET /api/metis/findings` — List findings
- `GET /api/metis/reports` — List reports

## Authentication

All protected routes require a valid Supabase JWT in the Authorization header:

```
Authorization: Bearer <access_token>
```

The middleware verifies the token against Supabase JWKS and extracts user claims.

## Rate Limiting

Rate limiting is applied to all `/api/*` routes using Cloudflare KV:

- Default: 100 requests per minute per IP
- Configurable via `RATE_LIMIT_REQUESTS` and `RATE_LIMIT_WINDOW_MS`
- Headers returned: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`

## Request Validation

All mutating endpoints use Zod schemas for validation. Invalid requests return 400 with detailed error messages.

## Error Responses

All errors follow a consistent format:

```json
{
  "error": "Error message",
  "requestId": "uuid"
}
```

Validation errors include field details:

```json
{
  "error": "Validation failed",
  "requestId": "uuid",
  "cause": [
    { "field": "email", "message": "Invalid email format" }
  ]
}
```

## Deployment

### Cloudflare Workers

```bash
# Login to Cloudflare
wrangler login

# Deploy
npm run deploy
```

### Production Environment Variables

Set in Cloudflare Dashboard → Workers → Your Worker → Settings → Variables:

- `ENVIRONMENT=production`
- `LOG_LEVEL=info`
- `SUPABASE_JWKS_URL=...`
- `SUPABASE_ISSUER=...`
- `ALLOWED_ORIGINS=https://your-domain.com`
- `RATE_LIMIT_REQUESTS=100`
- `RATE_LIMIT_WINDOW_MS=60000`

## Testing

```bash
# Run tests
npm run test

# Run with coverage
npm run test -- --coverage
```

## Supabase JWT Verification

The `verifyJWT` function in `src/utils/jwt.ts`:
1. Fetches JWKS from Supabase (cached for 10 minutes)
2. Finds matching key by `kid` from token header
3. Verifies RSASSA-PKCS1-v1_5 signature
4. Validates `exp`, `nbf`, `iss`, `sub`, `email` claims

## License

Private — Sentriora Ltd