// Boot-time env validation. Fails at `next build` (or first import) if required
// vars are missing or malformed — catches deploy mistakes before traffic hits.
// Import `env` instead of `process.env` everywhere on the server.

import { siteUrl, senderEmail } from './site-url'
import { z } from 'zod'

const schema = z.object({
  // ─── Required ──────────────────────────────────────────────────────────────
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid postgres URL'),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),
  GUEST_AUTH_SECRET: z.string().min(32, 'GUEST_AUTH_SECRET must be at least 32 characters'),
  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL must be a valid email'),
  RESEND_API_KEY: z.string().startsWith('re_', 'RESEND_API_KEY must start with re_'),
  NEXT_PUBLIC_URL: z.string().optional(),
  // Required in production while ONLINE_BOOKING_ENABLED=true, see senderEmail().
  RESEND_FROM: z.string().email().optional(),
  CRON_SECRET: z.string().min(32, 'CRON_SECRET must be at least 32 characters'),
  OWNER_WHATSAPP_NUMBER: z
    .string()
    .regex(/^\+\d{7,15}$/, 'OWNER_WHATSAPP_NUMBER must be in E.164 format (+66...)'),

  // ─── Optional features ─────────────────────────────────────────────────────
  // Google sign-in (graceful degradation — login pages hide the button if unset)
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  ANTHROPIC_API_KEY: z
    .string()
    .startsWith('sk-ant-', 'ANTHROPIC_API_KEY must start with sk-ant-')
    .optional(),
  AXIOM_DATASET: z.string().optional(),
  AXIOM_TOKEN: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().regex(/^G-/).optional(),
  NEON_API_KEY: z.string().optional(),

  // ─── Event data sources (graceful degradation) ────────────────────────────
  TICKETMASTER_API_KEY: z.string().optional(),
  SERPAPI_KEY: z.string().optional(),   // Google Events via SerpApi — 100 searches/mo free
  TAT_API_KEY: z.string().optional(),   // TAT Data API v2 — official Thai events + attractions
  OPENSKY_USERNAME: z.string().optional(),
  OPENSKY_PASSWORD: z.string().optional(),
  EVENTPOP_API_KEY: z.string().optional(),
  AVIATIONSTACK_API_KEY: z.string().optional(),
  PREDICTHQ_API_KEY: z.string().optional(),

  // ─── Google Places API (graceful degradation) ──────────────────────────────
  GOOGLE_PLACES_API_KEY: z.string().optional(),   // server-only, IP-restricted
  GOOGLE_HOSTEL_PLACE_ID: z.string().optional(),  // Google Place ID for UNIT 2
})

function parseEnv() {
  // Treat empty strings as undefined — .env.local often has empty optional vars
  const stripped = Object.fromEntries(
    Object.entries(process.env).map(([k, v]) => [k, v === '' ? undefined : v])
  )
  const result = schema.safeParse(stripped)
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`
    )
    throw new Error(
      `Environment variable validation failed:\n${lines.join('\n')}\n\nCheck .env.example for reference.`
    )
  }
  return { ...result.data, NEXT_PUBLIC_URL: siteUrl(result.data.NEXT_PUBLIC_URL), RESEND_FROM: senderEmail(result.data.RESEND_FROM) }
}

export const env = parseEnv()
