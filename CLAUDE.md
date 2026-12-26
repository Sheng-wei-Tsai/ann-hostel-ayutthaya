# CLAUDE.md — UNIT 2 Hostel Booking Platform

> Operating manual for Claude Code and any AI agent working in this repository.
> Read this fully before touching a file. It is the contract.

---

## Project Snapshot

| Field | Value |
|---|---|
| **Product** | Unit2 Hostel Ayutthaya — online booking platform |
| **Address** | 77 5, Ho Rattanachai, Phra Nakhon Si Ayutthaya District, Phra Nakhon Si Ayutthaya 13000, Thailand |
| **Phone** | +66 99 002 2486 |
| **Stay** | Check-in 14:00 and checkout 12:00 local time. Google Maps facts and pin live in `src/lib/hostel.ts`. |
| **Email** | unittwo.ayu@gmail.com |
| **Instagram** | Unit2 Hostel Ayutthaya |
| **Capacity** | 8 beds — 4-Bed Male Dorm (bunk, beds A–D) + 4-Bed Female Dorm (single, beds A–D) |
| **Price** | Current code: 350 THB per bed/night, 300 for 7+ nights. Owner review pending |
| **Stack** | Next.js 15.5 App Router · Tailwind v4 · shadcn/ui · Drizzle + Neon · Resend · Vercel Fluid Compute |
| **Languages** | EN (`/en`) · TH (`/th`) · zh-CN (`/zh`) |
| **Repo root** | `ann_hostel_in_ayutthaya/` |

---

## Quickstart

```bash
# 1. Install
pnpm install --frozen-lockfile  # pnpm 10, Node 22

# 2. Environment
cp .env.example .env.local
# Fill: DATABASE_URL, AUTH_SECRET, GUEST_AUTH_SECRET, ADMIN_EMAIL,
#       RESEND_API_KEY, RESEND_FROM, ONLINE_BOOKING_ENABLED=true (for the booking flow), NEXT_PUBLIC_URL, CRON_SECRET, OWNER_WHATSAPP_NUMBER

# 3. Database
pnpm db:generate    # generate migration files from schema
pnpm db:migrate     # apply to local/dev Neon branch
pnpm db:seed        # local rooms, beds, sample tours and admin only

# 4. Dev server
pnpm dev            # http://localhost:3000  (redirects to /en)

# 5. Test (watch mode during development)
pnpm test

# 6. Full gate (run before every commit)
pnpm verify
```

---

The verification script builds before E2E. Lighthouse is a manual check. Use `pnpm exec playwright install chromium webkit` before the browser suite. Never run build and dev against the same .next directory.

## All pnpm Scripts

| Script | What it does | When to run |
|---|---|---|
| `pnpm dev` | Next.js dev server + Turbopack | During development |
| `pnpm build` | Production build | CI, before deploy |
| `pnpm start` | Run production build locally | After `build` |
| `pnpm test` | Vitest in watch mode | During development |
| `pnpm test:run` | Vitest single-pass (unit + integration) | CI |
| `pnpm test:e2e` | Playwright on localhost HTTPS (OpenSSL, run pnpm build first) | CI |
| `pnpm test:e2e:booking-off` | Booking-off Playwright suite (build first with `ONLINE_BOOKING_ENABLED` and `RESEND_FROM` unset) | CI |
| `pnpm test:e2e:ui` | Playwright with UI debugger | Debugging e2e |
| `pnpm verify` | typecheck + lint + translate:check + test:run, then build + E2E with booking on, then again with booking off | Before every commit |
| `pnpm typecheck` | `tsc --noEmit` strict mode | After changing types |
| `pnpm lint` | next lint | After changing code |
| `pnpm lint:fix` | eslint --fix | After changing code |
| `pnpm db:generate` | Drizzle Kit generate migrations | After editing `db/schema.ts` |
| `pnpm db:migrate` | Apply pending migrations | After `db:generate` |
| `pnpm db:studio` | Drizzle Studio (DB browser) | Inspecting DB state |
| `pnpm db:seed` | Seed rooms, beds, and tours | Fresh dev database |
| `pnpm db:reset` | Drop + re-migrate + seed | When schema changes break dev |
| `pnpm emails:dev` | React Email preview server | Editing email templates |
| `pnpm translate:check` | Assert EN/TH/ZH message keys in sync | Before merging i18n changes |
| `pnpm photos:optimize` | Batch-optimize JPEG assets → `public/photos/` | One-time, after new photos added |

---

## Folder Map

```
/                         — repo root, config files, spec docs
db/                       — Drizzle schema (source of truth), migrations, seed
messages/                 — i18n translation JSON (en, th, zh)
public/                   — static assets, brand SVGs, optimized photos
scripts/                  — one-time or CI utility scripts
src/app/                  — Next.js App Router pages and API routes
src/app/[locale]/         — all user-facing pages, locale-prefixed
src/app/admin/            — owner admin panel (auth-gated)
src/app/api/              — API routes (availability stream, owner decisions, auth, cron)
src/components/ui/        — shadcn/ui base components (do not edit manually)
src/components/brand/     — Logo, KranokDivider, LotusBreak, TempleWatermark
src/components/booking/   — DateRangePicker, BedSeatMap, StickyBookBar, CheckoutForm
src/components/marketing/ — Hero, RoomCard, AmenityList, LocationMap, TourCard
src/components/admin/     — CalendarGrid, ReservationRow, BlackoutDialog
src/emails/               — React Email templates (trilingual)
src/lib/                  — Pure utilities: availability, pricing, i18n, db client
src/server/actions/       — Server actions (all DB writes go through here)
src/server/auth.ts        — Magic-link admin authentication
src/styles/               — globals.css (design tokens, font imports)
tests/unit/               — Vitest unit tests (pure functions)
tests/integration/        — Vitest integration tests (server actions, API, DB)
tests/e2e/                — Playwright end-to-end tests
tests/fixtures/           — Shared test factories and mock data
logo/                     — Original logo asset (JPEG)
rooms/                    — Original room photos (JPEG)
outlook/                  — Exterior photos (JPEG)
menu/                     — Reference menu/pricing card (JPEG)
```

---

## The Contract (Non-Negotiables)

### Test-Driven Development — the ratchet

1. **Red** — write the smallest failing test that expresses the next behavior.
2. **Green** — write the least code to make it pass.
3. **Refactor** — clean up, re-run, commit.

**No production code may be written before its failing test.** This is not a suggestion. If you are tempted to write the implementation first, stop. Write the test first.

### Code rules

- **No raw hex colors in JSX or TSX.** Use design tokens only: `bg-cream`, `text-brown`, `border-sand`, etc. Tailwind lint will catch violations.
- **No polling for availability.** Use `useAvailabilityStream()` hook which wraps the SSE connection. Never use `setInterval` to re-fetch availability.
- **No direct DB writes from client components.** All mutations go through server actions in `src/server/actions/`. Client components call server actions — never `fetch('/api/...')` for mutations.
- **All UI strings via `useTranslations()`.** Never hardcode English copy in JSX. Every string lives in `messages/{locale}.json`.
- **Server actions validate with Zod.** Every server action parses its input with a Zod schema. Errors are returned as `{ ok: false, error: string }` — never thrown to the client.
- **Gender invariant enforced at server + DB.** The booking flow checks `guest.gender === room.gender` in the server action AND a DB trigger enforces it. Do not skip either.
- **Migrations only via Drizzle Kit.** Never hand-edit files in `db/migrations/`. Run `pnpm db:generate` to regenerate, then commit the generated file.

### Architecture boundaries

```
Client Component
  → Server Action  (src/server/actions/*.ts)
      → src/lib/db.ts (Drizzle client)
      → src/lib/availability.ts (pure, no DB)
      → src/lib/pricing.ts (pure, no DB)
      → src/lib/email-tasks.ts
      → src/lib/resend.ts

API Routes (src/app/api/)
  → Same lib layer — never import from src/components/ or src/app/

Server Component
  → Direct DB query via src/lib/db.ts
  → useTranslations from next-intl/server
```

**Forbidden:**
- `src/components/` importing server internals other than exported server actions from `src/server/`
- `src/app/api/` importing from `src/components/`
- `src/lib/` importing from `src/app/` or `src/components/`
- Circular imports of any kind

---

## Adding a New Page

1. Create the file at `src/app/[locale]/<slug>/page.tsx`.
2. Check `src/lib/nav.ts` and `src/app/sitemap.ts` for public links. Locale routing lives in `src/lib/i18n.ts`.
3. Add translation keys to `messages/en.json` under the route namespace.
4. Run `pnpm translate:check` — it will fail. Add complete translations to `messages/th.json` and `messages/zh.json`.
5. Add a Playwright test in `tests/e2e/<slug>.spec.ts` with at minimum: page loads in all 3 locales, no axe violations.
6. Run `pnpm verify` — all green before committing.

## Adding a New Translation Key

1. Add the key to `messages/en.json`.
2. Run `pnpm translate:check` — will fail for TH and ZH.
3. Add the key to both with complete translations. Key parity alone does not validate content.
4. Never delete a key from EN without removing it from TH and ZH in the same commit.

## Online Booking Switch

- `onlineBookingEnabled()` in `src/lib/online-booking.ts` is the only place that reads `ONLINE_BOOKING_ENABLED`. Do not read the variable anywhere else.
- Any new public action that saves a booking or promises an email must check it on the server first.
- `bookingOff` in `messages/*.json` mirrors the keys it replaces when booking is off. If you add or change copy that tells guests to book online or wait for an email, add the matching `bookingOff` string in all three locales.
- `emailConfigured()` in `src/lib/resend.ts` decides whether email sign-in is offered.

## Adding a New Room Type

(Unlikely in v1, but for future reference.)
1. Update `db/seed.ts` and review room constraints in `db/schema.ts`.
2. Run `pnpm db:generate && pnpm db:migrate`.
3. Add bed rows to the seed.
4. Update `messages/*.json` with room descriptions.
5. Create a `src/app/[locale]/rooms/[slug]/page.tsx` using the existing dorm template.
6. Update availability math in `src/lib/availability.ts` if capacity assumptions changed.
7. Write unit tests for the new capacity path before implementing.

---

## Testing Reference

### Unit tests (`tests/unit/`)
- File naming: `<module>.test.ts` mirroring `src/lib/<module>.ts`
- Use Vitest `describe` / `it` / `expect`. No React, no DB.
- Avoid mocking — prefer pure functions that take arguments over modules that reach out.
- Example: `tests/unit/availability.test.ts` tests `src/lib/availability.ts` with plain JS date objects and reservation arrays.

### Integration tests (`tests/integration/`)
- Existing suites use pg-mem. Test database triggers separately with a disposable PostgreSQL instance.
- Each test file creates a fresh schema and tears down after.
- Fixtures live in `tests/fixtures/` — use factory functions, not hardcoded objects.
- Test server actions by calling them directly (they are just async functions).
- Stub Resend and external providers. Exercise owner approvals and cash on arrival with a disposable PostgreSQL database.

### E2E tests (`tests/e2e/`)
- Playwright. Mobile viewport (390×844 iPhone 14) is the default; desktop is opt-in per test.
- Run full axe separately. The existing E2E helper checks critical violations with contrast disabled.
- Use `page.getByRole()` and `page.getByText()` — avoid CSS selectors.
- Test IDs are a last resort: use `data-testid` only when semantic selectors are impossible.
- Do not test implementation details — test user-visible behavior.

### The 8 golden acceptance scenarios (coverage is partial, verify before merging)
1. Happy path booking (EN, desktop + mobile)
2. Concurrent booking conflict (two contexts, same bed)
3. Gender mismatch blocked at UI and server
4. Trilingual booking flow (TH + ZH locales)
5. Cancellation: signed-in owner of booking ≥ 48h → release beds, < 48h → contact hostel
6. Admin blackout → live capacity drops on public site
7. Pending hold expiry (daily housekeeping releases the bed)
8. Mobile viewport: sticky book bar, one-thumb date picker

---

## Do NOT

- `git commit .env` or `.env.local` — ever.
- Skip migrations — if schema diverges from DB, the app breaks for everyone.
- Edit files in `db/migrations/` by hand — regenerate with Drizzle Kit.
- Send real mail from tests or seed production with sample tours.
- Add `console.log` to production code — use structured logging via `src/lib/logger.ts`.
- Hardcode the Ayutthaya timezone — use `Asia/Bangkok` from the env or constants file.
- Use `any` type — strict TypeScript is enforced. If you need an escape hatch, use `unknown` and narrow it.
- Write `<img>` tags — always use Next.js `<Image>` for photos.
- Use `useEffect` for data fetching — use server components or SWR with the availability hook.

---

## Debugging Runbook

| Problem | First step |
|---|---|
| SSE connection drops immediately | Check the direct PostgreSQL LISTEN connection, triggers, and the initial snapshot frame |
| Double-booking in test | Check `UNIQUE(bed_id, night)` constraint is applied; run `pnpm db:migrate` |
| Owner approval link expired | Check hold expiry in admin. Expired holds cannot be approved |
| `column "email_kind" does not exist` | Migration 0014 is missing. Apply migrations before deploying the code that needs them; 0014 is additive, so the previous release keeps working on the new schema |
| Guest email marked `stuck` | Automatic retry would be a guess (kind not recorded, or the booking has moved on). Check the booking and contact the guest by hand |
| Email not sending | Check Resend API key; run `pnpm emails:dev` to preview template |
| Translation key missing | Run `pnpm translate:check` — shows which keys are absent in which locale |
| Neon branch stale | `pnpm db:reset` on dev branch, or create a fresh Neon branch from Vercel |
| Lighthouse LCP fail | Check image sizing in `<Image>`, confirm `priority` on hero image, check font loading |
| Admin magic link not working | Confirm `ADMIN_EMAIL` matches env; check `AUTH_SECRET` is 32+ chars |

---

## Environment Variables Reference

```bash
# Database
DATABASE_URL=                  # postgres://... (Neon pooled connection string)

# Auth
AUTH_SECRET=                   # Random 32-char secret (openssl rand -hex 16)
GUEST_AUTH_SECRET=             # Separate 32-char secret for guest sessions
ADMIN_EMAIL=                   # unittwo.ayu@gmail.com

# Email
RESEND_API_KEY=                # re_...
RESEND_FROM=                   # verified bare address, required in production while ONLINE_BOOKING_ENABLED=true

# App
NEXT_PUBLIC_URL=               # https://annhostelinayutthaya.vercel.app (or http://localhost:3000)

# Online booking (only the exact value `true` is on, unset is off)
ONLINE_BOOKING_ENABLED=        # Off: /book shows WhatsApp/phone, server refuses requests, RESEND_FROM optional

# Booking approval (cash on arrival)
OWNER_WHATSAPP_NUMBER=         # E.164 format, e.g. +66990022486
CRON_SECRET=                   # 32-char bearer token for /api/cron/* routes

# Optional Google authentication and maps
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_PLACES_API_KEY=
GOOGLE_HOSTEL_PLACE_ID=ChIJb9uBSRyJHTERoFlaPhipQ90
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=

# AI (admin chat assistant — optional)
ANTHROPIC_API_KEY=             # sk-ant-...

# Optional observability
AXIOM_DATASET=                 # For structured logging
AXIOM_TOKEN=                   # For structured logging
NEXT_PUBLIC_GA_MEASUREMENT_ID= # Google Analytics (G-...)
SENTRY_DSN=                    # Sentry error tracking

# Rate limiting (required on Vercel production)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Event data sources (graceful degradation — app works without these)
SERPAPI_KEY=
TAT_API_KEY=
TICKETMASTER_API_KEY=          # 5K calls/day free
PREDICTHQ_API_KEY=             # 1000 calls/month free
OPENSKY_USERNAME=              # Optional — higher rate limits with account
OPENSKY_PASSWORD=
EVENTPOP_API_KEY=
AVIATIONSTACK_API_KEY=         # 100 req/month free
RAPIDAPI_KEY=                  # ONE key for all RapidAPI subscriptions (AeroDataBox, etc.)
```
