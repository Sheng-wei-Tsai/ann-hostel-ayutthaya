# UNIT 2 runtime workflows

Reviewed 2026-12-26. Development rules are in [CLAUDE.md](CLAUDE.md). See [the audit](docs/site-audit-2026-12.md) for open operational decisions. The old automation proposal is preserved in Git at 3c8e2b8.

## Booking and decisions

1. The guest selects dates and beds. `src/server/actions/createPendingReservation.ts` validates the request, computes the amount and inserts a pending owner request and one row per bed per night in a PostgreSQL transaction. Standard pricing in code is 350 THB per bed per night, 300 for seven nights or longer. No deposit is charged.
2. `src/lib/email-tasks.ts` sends the request receipt and owner decision links via Resend. Set `ONLINE_BOOKING_ENABLED=true`, a verified `RESEND_FROM` and a public HTTPS `NEXT_PUBLIC_URL`. The production fallback is https://annhostelinayutthaya.vercel.app. Do not infer an email origin from request headers.
3. The owner acts from authenticated admin controls or a signed link. GET presents a form. POST verifies and consumes the token. Decisions are single-use and expire in 48 hours. Approval selects unused codes for the reserved beds and sends the guest a link to `/{locale}/confirmation/{code}`. Rejection snapshots the allocation in the audit log and releases the bed nights.
4. Check real lockbox provisioning before accepting guests. An exhausted pool raises an alert but confirmation can still succeed. Codes require physical rotation. The seed contains no usable credentials.
5. The guest pays cash at check-in. A signed-in guest can cancel their own booking at least 48 hours before the 14:00 Bangkok arrival. Admins can override this cutoff. There is no automated refund or cancellation receipt.

## Access and availability

- Admin magic links last 15 minutes. Guest magic links last one hour. Both create separate 30-day session cookies through route handlers. Google OAuth is optional and requires both credentials and a matching callback URL.
- `/api/availability/stream` sends an initial grid and listens for PostgreSQL notifications on a dedicated direct connection. Check for an availability_reset frame, then a refresh after a bed change. A connected frame alone is insufficient. App queries use Drizzle with a pg pool.
- `/api/admin/chat` requires an admin session, rate limits requests and reads a summary of today's arrivals, departures and occupancy. It streams a response from Anthropic Haiku 4.5. It has no booking mutation tools.
- `pnpm translate:check` checks message keys. Human review is still needed for language quality and legal terms.

## Scheduled jobs

Vercel schedules are in `vercel.ts`. Each route requires a bearer token matching `CRON_SECRET`. Times below use Asia/Bangkok.

| Route under /api/cron/ | Daily time | Work |
| --- | --- | --- |
| housekeeping | 10:00 | Release expired pending bed nights, purge expired token records and retry failed mail |
| events-flights | 11:00 | Refresh event, attraction and flight caches from configured providers |
| places | 12:00 | Refresh Google place details, reviews, photos and distances |

A 48-hour hold can block inventory for almost 72 hours under the daily schedule. Check job logs and the released count before promising immediate expiry. Provider jobs may return 207 for partial success. Inspect individual errors and timestamps.
