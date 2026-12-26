# UNIT 2 Hostel — UX enhancement status

Reviewed 2026-12-26. Use [the site audit](docs/site-audit-2026-12.md) for release risks and [AGENT.md](AGENT.md) for live workflows. The implementation brief below is historical. Its file names, examples, estimates and proposed provider schedules are not deployment instructions.

| Phase | Current implementation | Still open |
| --- | --- | --- |
| 1 Photos | Optimized files, photo manifest, homepage strip, room galleries | Confirm replacements and final alt text with owner |
| 2 Self-check-in | Locale pages and navigation are available | Confirm lockbox provisioning, delivery and after-hours instructions |
| 3 Maps | Location page embeds Google Maps and displays nearby places | Original home mini-map proposal remains open |
| 4 Events and flights | Database caches, provider adapters, daily jobs, event and flight tabs and nearby attractions | Verify provider freshness, existing seeded dates and ticket destinations |
| 5 Desktop | Responsive sections, booking sidebar, two-month calendar, bed map and about/location grids | Current globe hero differs from the initial split concept. Keyboard and contrast work remains |

Run `pnpm verify` and `pnpm build` separately with pnpm 10. See the audit for actual results.

## Original design brief (archived)

 UNIT 2 Hostel — UX Enhancement Plan

 Context

 The site is functional (booking flow, admin, i18n all work) but visually bare:
 room pages show empty sand-colored placeholders instead of photos, the map is a
  link, there's no self-check-in guide, no live travel data, and desktop users
 see a narrow mobile column stretched to 1120px. 16 real hostel photos sit
 unused in /rooms/ and /outlook/. This plan brings the site to production visual
  quality.

 ---
 Phase 1 — Photo Pipeline & Gallery (foundation)

 Goal: Get all 16 photos web-accessible, create reusable gallery component.

 1.1 Optimize & serve photos

 - Rename outlook/ UUID filenames → exterior-1.JPEG, exterior-2.JPEG
 - Run pnpm photos:optimize → produces WebP files in public/photos/rooms/ and
 public/photos/outlook/
 - Verify output visually

 1.2 Create photo manifest

 - New file: src/lib/photos.ts
 - Typed constant mapping room slugs → hero image + gallery array + common
 photos (exterior, self-check-in keys, toilets)
 - Reused by room pages, home page, self-check-in page, about page

 1.3 Create PhotoGallery component

 - New file: src/components/marketing/PhotoGallery.tsx (client component)
 - Uses yet-another-react-lightbox (already installed) + next/image
 - Props: images: { src: string; alt: string }[], responsive grid (grid-cols-2
 lg:grid-cols-3)
 - Click to open lightbox with swipe/keyboard nav

 1.4 Fix broken image refs on home page

 - File: src/app/[locale]/page.tsx lines 74-75, 96
 - Replace '/photos/rooms/bunk-beds.webp' / '/photos/rooms/single-beds.webp'
 with manifest paths
 - Replace <div className="aspect-[4/3] bg-sand" /> with <Image> components

 1.5 Add photos to room detail pages

 - File: src/app/[locale]/rooms/[slug]/page.tsx
 - Hero: replace empty bg-sand with <Image src={ROOM_PHOTOS[slug].hero} priority
  fill />
 - Add <PhotoGallery> below hero showing 5 room photos

 Tests: tests/unit/photos.test.ts (manifest validity), update
 tests/e2e/pages.spec.ts (room pages load images)

 ---
 Phase 2 — Self-Check-In Page

 Goal: Dedicated step-by-step guide for guests arriving outside reception hours.

 2.1 Create page

 - New file: src/app/[locale]/self-checkin/page.tsx
 - 5 numbered steps with Lucide icons:
   a. Arrive at UNIT 2 — exterior photo, address, check-in from 14:00
   b. Find the key box — self-check-in-keys.webp photo, lockbox location
   c. Enter your code — explain code sent via email 24h before
   d. Find your room — male/female dorm entry photos, room labels
   e. Wi-Fi & checkout — network name, checkout by 12:00, key return

 2.2 Layout

 - Mobile: vertical numbered steps
 - Desktop (lg:): alternating image left/right with lg:grid-cols-2

 2.3 i18n

 - New namespace: selfCheckin in en.json, th.json, zh.json
 - Keys: title, subtitle, step1.title, step1.body, ... through step5

 2.4 Navigation

 - Add to SiteNav links
 - Link from about page self-check-in section
 - Add route to src/lib/i18n.ts

 Test: tests/e2e/self-checkin.spec.ts — loads in 3 locales, no a11y violations

 ---
 Phase 3 — Google Maps Embed

 Goal: Interactive map on location page, replace placeholder.

 3.1 Approach: Keyless iframe embed

 - No API key, no npm package, no billing — use
 https://www.google.com/maps?q=14.3569,100.5680&z=15&output=embed
 - Hostel coordinates: 14.3570115° N, 100.5777252° E (Unit2 Hostel Ayutthaya, see `src/lib/hostel.ts`)
 - Falls back gracefully (the existing "Get Directions" link stays below)

 3.2 Create map component

 - New file: src/components/marketing/GoogleMapEmbed.tsx (server component)
 - Renders <iframe> with loading="lazy", allowFullScreen, proper title for a11y
 - Props: className, height
 - If NEXT_PUBLIC_GOOGLE_MAPS_KEY env var is set, upgrade to Embed API v1 for
 richer result

 3.3 Update location page

 - File: src/app/[locale]/location/page.tsx
 - Replace placeholder div (lines 39-52) with <GoogleMapEmbed />
 - Desktop layout: lg:grid-cols-3 — map spans 2 cols, attractions list 1 col
 - Translate NEARBY attraction names via i18n (currently hardcoded English)

 3.4 Add mini-map to home page location section

 - File: src/app/[locale]/page.tsx, LocationSection (lines 148-162)
 - Add a small <GoogleMapEmbed height={200} /> above the distance bullets

 Test: Update tests/e2e/pages.spec.ts — location page renders iframe

 ---
 Phase 4 — Live Events & Flights

 Goal: Show upcoming events near Ayutthaya/Bangkok and arriving flights to
 nearby airports.

 4.1 DB schema — two new cache tables

 - File: db/schema.ts
 - cached_events: id, source, externalId (unique), title, venue, eventDate,
 imageUrl, ticketUrl, fetchedAt, expiresAt
 - cached_flights: id, airportCode (DMK/BKK), airline, flightNumber,
 departureCity, scheduledArrival, status, fetchedAt
 - Run pnpm db:generate && pnpm db:migrate

 4.2 Events — Ticketmaster Discovery API (free tier, 5K calls/day)

 - New file: src/lib/ticketmaster.ts
 - Fetches: GET
 /discovery/v2/events.json?city=Bangkok&radius=150&unit=km&size=10&sort=date,asc
 - Parses response into cached_events rows
 - Fallback: static Thai festival calendar (Songkran, Loi Krathong, etc.) keyed
 by month

 4.3 Flights — AviationStack API (free tier, 100 req/month)

 - New file: src/lib/aviationstack.ts
 - Fetches arrivals for DMK and BKK: GET
 /v1/flights?arr_iata=DMK&flight_status=scheduled&limit=10
 - Cache once daily per airport (60 req/month, within budget)

 4.4 Cron job

 - New file: src/app/api/cron/events-flights/route.ts
 - Same auth pattern as existing housekeeping cron (CRON_SECRET)
 - Events: refresh every 6 hours
 - Flights: refresh once daily, alternate DMK/BKK
 - Register in vercel.ts: { path: '/api/cron/events-flights', schedule: '0 */6 *
  * *' }

 4.5 UI components

 - New file: src/components/marketing/EventCard.tsx — card with image, title,
 date, venue, ticket link
 - New file: src/components/marketing/FlightCard.tsx — compact row: airline,
 flight#, from city, arrival time, airport badge

 4.6 Placement

 - New file: src/app/[locale]/events/page.tsx — dedicated events page with tabs
 (Events / Flights) using shadcn Tabs
 - Home page: add "Explore & Arrive" section below tours with 3 preview cards +
 "See all" link
 - Add to nav

 4.7 i18n

 - New namespaces: events, flights in all 3 locale files

 4.8 New env vars

 - TICKETMASTER_API_KEY — required for events
 - AVIATIONSTACK_API_KEY — required for flights
 - Add both to .env.example

 Tests: tests/unit/ticketmaster.test.ts (parser),
 tests/unit/aviationstack.test.ts (parser), tests/e2e/events.spec.ts (page
 loads, shows fallback when no data)

 ---
 Phase 5 — Desktop UX Improvements

 Goal: Make every page visually excellent on lg (1024px), xl (1280px), 2xl
 (1536px).

 5.1 Add max-w-wide token

 - Files: tailwind.config.ts + src/styles/globals.css
 - New max-width: wide: '1440px' for sections that should breathe on large
 screens

 5.2 Home page hero — split layout on desktop

 - File: src/app/[locale]/page.tsx, HeroSection
 - lg:: grid-cols-2 — text left, exterior photo right (from photo manifest)
 - Keep centered single-column on mobile

 5.3 Booking flow — sidebar order summary

 - New file: src/components/booking/DesktopBookingSidebar.tsx
 - hidden lg:block — shows pricing summary, selected dates, bed count
 - Sticky with sticky top-24
 - File: src/app/[locale]/book/page.tsx
 - Wrap in lg:grid lg:grid-cols-3 lg:gap-10 — steps in col-span-2, sidebar in
 col-span-1

 5.4 DateRangePicker — dual month on desktop

 - File: src/components/booking/DateRangePicker.tsx
 - Add doubleMonth prop: when true, render two month grids side by side
 - Use in book page with useMediaQuery or CSS: render two instances and hide one
  on mobile

 5.5 BedSeatMap — side-by-side dorms on desktop

 - File: src/components/booking/BedSeatMap.tsx
 - Change root from space-y-6 → space-y-6 lg:grid lg:grid-cols-2 lg:gap-8
 lg:space-y-0
 - Each dorm group in its own card on desktop

 5.6 About page — photo + text side by side

 - File: src/app/[locale]/about/page.tsx
 - Story section: lg:grid-cols-2 — text left, exterior photo right
 - Self-check-in section: photo left, text right

 5.7 Location page — already addressed in Phase 3.3

 5.8 Content pages general

 - FAQ: widen to max-w-3xl on lg:
 - Coworking: add interior photo, lg:grid-cols-2 feature layout
 - Tours: already has lg:grid-cols-3 — add proper tour images

 Test: Run all E2E tests at both mobile (390px) and desktop (1280px) viewports

 ---
 Implementation Order & Dependencies

 Phase 1 (photos)  ─┬─ Phase 2 (self-check-in)
                     ├─ Phase 3 (maps, independent)
                     ├─ Phase 5 (desktop UX, uses photos)
                     └─ Phase 4 (events/flights, independent but longest)

 Recommended sequence: 1 → 2 → 3 → 5 → 4

 Phase 4 (events/flights) is the riskiest (external API dependencies, free tier
 limits) and lowest priority for an 8-bed hostel. It can be deferred without
 blocking launch.

 ---
 Files Modified/Created Summary

 ┌────────┬──────────────────────────────────────────────────────────────────┐
 │ Action │                               Path                               │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Rename │ outlook/*.JPEG → friendly names                                  │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Run    │ pnpm photos:optimize                                             │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/lib/photos.ts                                                │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/components/marketing/PhotoGallery.tsx                        │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/components/marketing/GoogleMapEmbed.tsx                      │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/components/marketing/EventCard.tsx                           │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/components/marketing/FlightCard.tsx                          │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/components/booking/DesktopBookingSidebar.tsx                 │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/app/[locale]/self-checkin/page.tsx                           │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/app/[locale]/events/page.tsx                                 │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/app/api/cron/events-flights/route.ts                         │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/lib/ticketmaster.ts                                          │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ src/lib/aviationstack.ts                                         │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/app/[locale]/page.tsx (photos, hero desktop, events section) │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/app/[locale]/rooms/[slug]/page.tsx (hero photo, gallery)     │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/app/[locale]/location/page.tsx (map embed, desktop layout)   │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/app/[locale]/about/page.tsx (photos, desktop layout)         │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/app/[locale]/book/page.tsx (desktop sidebar)                 │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/components/booking/DateRangePicker.tsx (dual month)          │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/components/booking/BedSeatMap.tsx (side-by-side)             │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/components/layout/SiteNav.tsx (new links)                    │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ db/schema.ts (cached_events, cached_flights tables)              │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ vercel.ts (new cron)                                             │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ tailwind.config.ts (max-w-wide)                                  │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ src/styles/globals.css (--width-wide)                            │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ messages/en.json, th.json, zh.json (new namespaces)              │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Modify │ .env.example (new API keys)                                      │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ tests/unit/photos.test.ts                                        │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ tests/e2e/self-checkin.spec.ts                                   │
 ├────────┼──────────────────────────────────────────────────────────────────┤
 │ Create │ tests/e2e/events.spec.ts                                         │
 └────────┴──────────────────────────────────────────────────────────────────┘

 ---
 Verification

 After each phase:
 1. pnpm typecheck — no errors
 2. pnpm lint — no errors
 3. pnpm test:run — 78+ unit/integration tests pass
 4. DEV_PORT=3002 pnpm test:e2e — all E2E tests pass
 5. Manual check: open site at mobile (390px) AND desktop (1280px) viewports
 6. Check all 3 locales: /en, /th, /zh