# UNIT 2 Hostel Ayutthaya

The website for an 8-bed hostel and co-working space in Ayutthaya, Thailand, in English, Thai and Simplified Chinese. I built it for the hostel as freelance client work.

**[Visit the live site](https://annhostelinayutthaya.vercel.app)** · [Thai](https://annhostelinayutthaya.vercel.app/th) · [Simplified Chinese](https://annhostelinayutthaya.vercel.app/zh)

[![verify](https://github.com/Sheng-wei-Tsai/ann-hostel-ayutthaya/actions/workflows/verify.yml/badge.svg?branch=master)](https://github.com/Sheng-wei-Tsai/ann-hostel-ayutthaya/actions/workflows/verify.yml)

![Home page with the hostel's shopfront](docs/readme/home.webp)

| Bed availability | Booking page in Thai |
| --- | --- |
| <img src="docs/readme/availability.webp" alt="Calendar showing eight beds available for the chosen dates" width="560"> | <img src="docs/readme/book-th.webp" alt="Thai booking page with WhatsApp and phone buttons" width="260"> |

## Current status

The site is live and guests book by WhatsApp or phone. The online booking flow is built and tested, but switched off until the hostel has a verified email domain. A booking request is no use if neither the guest nor the owner can be emailed about it.

`ONLINE_BOOKING_ENABLED` controls this. The server checks it before writing anything, so calling the booking action directly is refused too. [See the switch](src/lib/online-booking.ts) and [its browser tests](tests/e2e/booking-off.spec.ts).

## Decisions worth reading

**Two guests want the same bed.** Checking availability first leaves a gap between the check and the write. A unique index on bed and night closes it, because PostgreSQL accepts only one of the two rows. [Booking action](src/server/actions/createPendingReservation.ts) · [Test](tests/integration/createPendingReservation.test.ts)

**Dorm rules hold in two places.** The hostel has one male and one female dorm. The server action checks the guest against the room, and a database trigger checks again, so another code path can't skip the rule. [Trigger](db/migrations/0010_production_hardening.sql)

**Availability updates without polling.** A change to a bed sends a PostgreSQL `NOTIFY`, and the server streams a fresh snapshot to open pages. If the live connection fails, visitors still get the first snapshot. [Stream route](src/app/api/availability/stream/route.ts)

**Each approval link works once.** The owner approves or declines a request from a signed email link. The token is recorded when it is used, so opening it again does nothing. [Test](tests/integration/owner-approval-token.test.ts)

## Stack

Next.js 15, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM, PostgreSQL on Neon, Resend and Vercel.

## Run it locally

You need Node 22, pnpm 10 and a PostgreSQL database for development.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local   # fill in the values, use a development database
pnpm db:migrate
pnpm db:seed                 # sample data, never run this against production
pnpm dev                     # http://localhost:3000
```

Set `ONLINE_BOOKING_ENABLED=true` in `.env.local` to work on the booking flow.

## Tests

```bash
pnpm test:run                # unit and integration tests
pnpm exec playwright install chromium webkit
pnpm verify                  # every check, with browser tests for booking on and off
```

Integration tests use an in-memory PostgreSQL emulator. Browser tests run against a production build and a real PostgreSQL database, in Chrome and Safari engines. GitHub Actions runs both booking modes on every pull request.

Photos and the UNIT 2 name and logo belong to the hostel.
