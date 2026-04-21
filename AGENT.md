# AGENT.md — UNIT 2 Hostel Runtime Agents Spec

> Specification for all automated agents running alongside the application.
> These are *runtime* agents, not Claude Code dev agents.
> Each section defines: Purpose · Trigger · Inputs · Tools · Guardrails · Failure modes · Observability · Tests.

---

## Overview

Four runtime agents support the UNIT 2 booking platform:

| Agent | Type | Where it runs |
|---|---|---|
| **Booking Confirmation Agent** | Event-driven | Vercel Function (triggered by Stripe webhook) |
| **Availability Broadcaster** | Long-running daemon | Vercel Fluid Compute (SSE route) |
| **Admin-Assist Agent** | Interactive (AI, Claude API) | Admin dashboard, server-side |
| **Content / Translation Agent** | CI job | GitHub Actions (build-time) |

---

## 1. Booking Confirmation Agent

### Purpose
When a Stripe `payment_intent.succeeded` event arrives, atomically: confirm the reservation in DB, allocate a lockbox code, and send a trilingual confirmation email to the guest.

### Trigger
`POST /api/webhooks/stripe` — Stripe calls this after deposit payment succeeds.
The route verifies the Stripe signature before handing off to the agent.

### Inputs
```typescript
{
  stripePaymentIntentId: string,   // from Stripe event
  reservationCode: string,         // from PaymentIntent metadata
  locale: 'en' | 'th' | 'zh',     // from PaymentIntent metadata
}
```

### Tools (internal functions, not LLM tools)
- `confirmReservation(code, piId)` — atomically sets `reservations.status = 'confirmed'` where `stripe_pi_id = piId` and status is still `'pending'`. Returns `{ ok, reservation }`.
- `issueLockboxCode(bedId, reservationId)` — selects the next unused code from the `lockbox_codes` rotation table; marks it assigned.
- `sendConfirmationEmail(reservation, guest, beds, lockboxCodes, locale)` — calls Resend with the `ReservationConfirmed` React Email template.
- `logAudit(actor, action, entity, id, diff)` — writes to `audit_log`.

### Execution sequence
```
1. Verify Stripe webhook signature → reject if invalid (400)
2. Parse event; extract paymentIntentId and metadata
3. SELECT reservation WHERE stripe_pi_id = piId FOR UPDATE SKIP LOCKED
   → if not found or status ≠ 'pending': log "already processed / not found", return 200 (idempotent)
4. confirmReservation() — sets status = 'confirmed', records confirmed_at
5. issueLockboxCode() — one code per bed in the reservation
6. sendConfirmationEmail() — locale-appropriate template
7. logAudit('stripe-webhook', 'reservation.confirmed', 'reservations', id, diff)
8. pg_notify('availability', json) fires automatically from DB trigger on step 4
9. Return 200
```

### Guardrails
- **Idempotent on `stripe_pi_id`**: if a duplicate webhook arrives after confirmation, steps 3–7 are skipped; we return 200 to Stripe (preventing retries).
- **Signature verification first**: the function exits immediately (400) if `stripe.webhooks.constructEvent` throws. Raw body must not be parsed before this check.
- **Transaction**: steps 4–5 run inside a single Postgres transaction. If lockbox issuance fails, confirmation rolls back.
- **No side effects before confirmation**: emails are sent only after the DB write commits successfully.
- **Rate limit**: Stripe delivers at most once per `payment_intent.succeeded`. If somehow called twice concurrently, `FOR UPDATE SKIP LOCKED` ensures only one wins.

### Failure Modes
| Failure | Behaviour |
|---|---|
| Resend 5xx on email send | Write `reservation.email_status = 'failed'`; enqueue retry job in Vercel Queues (3 attempts, exponential backoff 30s / 90s / 270s) |
| After 3 Resend failures | Set `email_status = 'stuck'`; send a fallback alert email to `ADMIN_EMAIL` via a secondary Resend call; log `ALERT_reservation_email_stuck` |
| Lockbox pool exhausted | This should never happen (8 beds × rotating codes). Alert admin and set reservation to `confirmed_no_lockbox` — guest contacts hostel directly |
| Stripe sends event for unknown reservation | Log `WARN_stripe_orphan_payment_intent`; return 200 (do not retry) |
| DB connection failure | Vercel Function re-throws → Stripe retries the webhook up to 3 times over 24h |

### Observability
- Structured log on every webhook call: `{ event: 'stripe_webhook', pi: ..., reservation: ..., status: ..., duration_ms: ... }`
- Metric: `booking.confirmed` counter (Axiom or Vercel Analytics custom event)
- Alert: any `ALERT_` prefixed log → triggers email to ADMIN_EMAIL via a Vercel Log Drain hook

### Tests
- `tests/integration/stripe-webhook.test.ts`
  - `it('confirms reservation on payment_intent.succeeded')`
  - `it('is idempotent — second call with same pi skips all side effects')`
  - `it('rejects invalid stripe signature with 400')`
  - `it('rolls back if lockbox issuance fails')`
  - `it('enqueues email retry on Resend 5xx')`

---

## 2. Availability Broadcaster

### Purpose
Maintain a persistent Server-Sent Events connection per browser tab on the booking page. Push real-time bed availability diffs (from `pg_notify`) to all connected clients within ~100ms of any reservation change.

### Trigger
`GET /api/availability/stream` — opened by the `useAvailabilityStream()` client hook on mount.

### Architecture
```
Postgres  ─────pg_notify('availability', json)──────►  Broadcaster Function
                                                              │
                                        ┌─────────────────────┼──────────────────┐
                                        ▼                     ▼                  ▼
                                   Client Tab A         Client Tab B         Client Tab C
                                   (SSE EventSource)   (SSE EventSource)   (SSE EventSource)
```

The route is a Vercel Fluid Compute function (NOT an Edge Function) — it holds a long-lived Node.js connection to Postgres via `pg.Client.query('LISTEN availability')`. Fluid Compute's instance reuse means multiple SSE connections share a warm instance and a single LISTEN connection when possible.

### SSE Frame Schema
```json
{
  "type": "availability_update",
  "beds": [
    { "bedId": "m-a", "date": "2026-04-15", "status": "booked" },
    { "bedId": "f-c", "date": "2026-04-15", "status": "available" }
  ],
  "ts": 1744819200000
}
```

Heartbeat frame every 25 seconds (keeps connection alive through proxies):
```
: heartbeat\n\n
```

### Guardrails
- **Per-connection rate limit**: max 3 SSE connections per IP (checked via header). Excess → 429.
- **Max connection lifetime**: 4 minutes (Vercel Fluid Compute function timeout is 300s). Client auto-reconnects with `EventSource` built-in retry.
- **Query parameter validation**: `?from=YYYY-MM-DD&to=YYYY-MM-DD` must parse as valid dates; `to` must be ≥ `from`; range ≤ 30 days. Invalid → 400 immediately.
- **Graceful shutdown on SIGTERM**: flush pending SSE frame, close `EventSource`, release Postgres client.
- **No auth required**: availability is public information. The stream exposes no PII.

### Failure Modes
| Failure | Behaviour |
|---|---|
| Postgres LISTEN connection drops | Catch error, send SSE `{ type: 'reconnect' }` frame, client reconnects (EventSource auto-retry) |
| Client disconnects (tab closed) | `request.signal.aborted` → release Postgres client, exit |
| Vercel function cold start | First NOTIFY after reconnect re-fetches full snapshot; sends as `availability_reset` frame |
| Network partition > 25s | Client detects missed heartbeat, closes and reopens EventSource |

### Observability
- Log on connect/disconnect: `{ event: 'sse_connect' | 'sse_disconnect', ip_hash: ..., duration_s: ... }`
- Metric: `sse.active_connections` gauge (approximate, per instance)

### Tests
- `tests/e2e/availability-stream.spec.ts`
  - `it('pushes update within 1s when reservation is created')` (uses two Playwright contexts)
  - `it('pushes update within 1s when admin creates a blackout')`
  - `it('reconnects automatically after server-side close')`
  - `it('rejects invalid date range with 400')`
  - `it('rejects 4th connection from same IP with 429')`

---

## 3. Admin-Assist Agent

### Purpose
An AI assistant embedded in the `/admin` dashboard that helps the hostel owner with operations: summarize today's check-ins, search reservations, draft a reply to a guest inquiry, or propose a bed blackout. **All outputs are drafts — the owner must click "Apply" before anything changes.**

### Trigger
Owner types a message in the Admin Chat panel in `/admin`. Powered by the Claude API (claude-sonnet-4-6) via the Vercel AI SDK v6 `streamText`.

### System Prompt
```
You are the operations assistant for UNIT 2 Hostel in Ayutthaya, Thailand.
You help the hostel owner manage reservations, check-ins, tours, and guest communications.

You have access to the following tools. Use them to answer questions accurately.
Never invent data — always call a tool to get real information.

Constraints:
- You only perform hostel management tasks. Refuse anything unrelated.
- All actions you propose are DRAFTS. You may never directly modify the database.
  When you want to suggest a change, call proposeAction() — the owner confirms in the UI.
- Respond in the same language the owner writes in (Thai or English).
- Be concise. Owners are busy. Bullet points over paragraphs.
- Never expose guest passport/ID numbers or full payment details in responses.
```

### Tools (Claude API tool_use)
```typescript
searchReservations(query: string, status?: ReservationStatus, dateRange?: DateRange)
  → ReservationSummary[]   // name, dates, beds, status — no PII beyond name/email

summarizeToday()
  → { checkIns: GuestSummary[], checkOuts: GuestSummary[], occupancy: string, tours: TourSummary[] }

getAvailability(from: string, to: string)
  → BedAvailabilityGrid

draftReplyToGuest(reservationCode: string, intent: string, language: 'en' | 'th')
  → { subject: string, body: string }   // plain text draft only

proposeBlackout(bedIds: string[], from: string, to: string, reason: string)
  → { proposalId: string }   // stores a draft in UI state for owner confirmation

proposeReservationStatus(reservationCode: string, newStatus: string, notes?: string)
  → { proposalId: string }   // same pattern — owner confirms before DB write
```

### Guardrails
- **No write tools**: every tool that changes state returns a `proposalId` only. The actual DB write requires the owner to click "Apply" in the UI, which calls the corresponding server action separately.
- **Topic lock**: if the owner's message is not about hostel operations, the agent replies: "I'm only able to help with UNIT 2 hostel operations." — no tool calls.
- **PII masking**: guest ID document numbers are never returned by tools. Full card numbers are never stored.
- **Rate limit**: max 20 tool calls per conversation turn to prevent runaway loops.
- **Context window**: only the last 20 messages are sent to the API. Older messages are summarized server-side and injected as a `<context>` block.

### Failure Modes
| Failure | Behaviour |
|---|---|
| Claude API timeout / 5xx | Return a user-facing error: "Assistant temporarily unavailable. Try again." — do not retry automatically |
| Tool throws DB error | Agent receives a tool error result; informs the owner naturally ("I couldn't retrieve that — try again or check the logs") |
| Tool call loop (>20 calls) | Hard-break the stream, log `WARN_agent_tool_loop`, return partial response |

### Observability
- Log each conversation turn: `{ event: 'admin_agent_turn', tool_calls: [...], input_tokens: N, output_tokens: N }`
- Do NOT log message content (PII risk). Log tool names and result shapes only.

### Tests
- `tests/integration/admin-agent.test.ts`
  - `it('returns today summary when asked')` — mock Claude API response
  - `it('refuses off-topic requests')`
  - `it('proposes a blackout draft without writing to DB')`
  - `it('masks guest ID in search results')`

---

## 4. Content / Translation Agent

### Purpose
A CI job that keeps EN / TH / ZH translation files in sync. It detects missing keys, translates them via the Claude API, and opens a draft PR for human review. It never auto-merges.

### Trigger
- Manually: `pnpm translate:check` (local dev — read-only, reports missing keys, exits non-zero if any found)
- CI: runs on every PR that touches `messages/` or `src/` (key additions detected by AST scan)

### Execution (CI mode)
```
1. Parse messages/en.json → canonical key list
2. Parse messages/th.json and messages/zh.json
3. Diff: find keys present in EN but absent in TH or ZH
4. If no missing keys → exit 0
5. For each missing key:
   a. Build a prompt: "Translate this UI string from English to [Thai|Chinese Simplified].
      Context: [namespace, surrounding keys].
      Keep the same tone (friendly, clean, minimal). Do not translate brand names (UNIT 2, Ayutthaya).
      Preserve any {interpolation} variables exactly as-is."
   b. Call Claude API (claude-haiku-4-5) — cheap and fast for short strings
   c. Insert the translated value as a placeholder prefixed with "[AUTO] "
6. Write updated th.json and zh.json
7. Open a GitHub PR: title "chore(i18n): auto-translate missing keys [en→th,zh]"
   Body includes a table of all translated strings for human review.
8. Assign the PR to ADMIN_EMAIL for review.
9. Exit 0 (CI passes — translations are pending human review, not blocking)
```

### Guardrails
- **Never auto-merges**: the PR must be manually reviewed and merged. Thai tone is cultural — machine translations are starting points.
- **Prefix `[AUTO]`**: all machine-translated strings are prefixed in the JSON so reviewers know which to verify.
- **Interpolation safety**: any `{variable}` in the EN string is extracted before translation and re-inserted after. If Claude drops a variable, the script re-inserts it and flags with `[INTERPOLATION_CHECK]`.
- **Brand names locked**: `UNIT 2`, `Ayutthaya`, `Wat Rachaburana` are passed as do-not-translate terms in the prompt.
- **Max 50 keys per run**: if more than 50 keys are missing, the job fails loudly and requires manual intervention (likely a bulk import scenario).

### Failure Modes
| Failure | Behaviour |
|---|---|
| Claude API error | Log the error, skip that key, continue. PR includes a `[TRANSLATE_FAILED: error message]` placeholder. |
| GitHub PR creation fails | Exit non-zero; CI surfaces the error; no silent failure |
| Circular key reference detected | Exit non-zero immediately with a clear error message |

### Tests
- `tests/unit/translate-check.test.ts`
  - `it('detects missing keys in zh.json')`
  - `it('preserves {interpolation} variables through translation')`
  - `it('does not translate brand names')`
  - `it('exits non-zero when keys are missing (check mode)')`

---

## Agent Interaction Diagram

```
Guest Browser
    │
    │  EventSource (SSE)
    ▼
Availability Broadcaster ◄──── pg_notify ◄──── any DB write
                                                    ▲
                                                    │
Guest: POST /api/webhooks/stripe ──────► Booking Confirmation Agent
                                              │
                                              ├── confirmReservation()
                                              ├── issueLockboxCode()
                                              └── sendConfirmationEmail() ──► Resend

Owner: Admin Chat ──────────────────────► Admin-Assist Agent
                                              │
                                              ├── searchReservations() (read)
                                              ├── summarizeToday() (read)
                                              └── proposeBlackout() → UI draft
                                                         │
                                              Owner clicks "Apply"
                                                         │
                                                         ▼
                                              server action writes DB
                                                         │
                                                         ▼
                                                   pg_notify ──► Broadcaster

CI / pnpm translate:check ─────────────► Translation Agent
                                              │
                                              └── Claude API (haiku) → PR draft
```

---

## Shared Agent Principles

1. **Tools over hallucination.** Agents call tools to get real data. They never invent reservation codes, bed labels, or availability figures.
2. **Least privilege.** Each agent has only the tools it needs. The Broadcaster has no write tools. The Admin-Assist agent's write tools only create proposals, not DB writes.
3. **Idempotency.** Any agent that writes (Confirmation Agent) checks before writing. Running it twice produces the same result.
4. **Observability-first.** Every agent emits structured logs. Metrics are counted. Alerts are triggered on `ALERT_` prefix logs.
5. **Human in the loop for irreversible actions.** Admin-Assist never commits changes. Translation Agent never auto-merges. Confirmation Agent only writes because the guest already paid — that is the human signal.
6. **Graceful degradation.** If an agent fails, the core booking still exists in the DB. Email can be retried. SSE reconnects. The system never fails silently.
