# Events Page — Production Readiness Plan

> Goal: make `/[locale]/events` production-ready — many fresh events with reliable images,
> "hot right now" relevance, historical attractions around the hostel, consistent data
> structure, and a layout that converts browsers into bookers.
> Status: PLAN (approved scope pending). Written 2026-06-13.

---

## 1. Diagnosis — why the page is weak today

Audited code (`src/lib/{google-events,eventpop,predicthq,ticketmaster,bandsintown}.ts`,
`src/app/api/cron/events-flights/route.ts`, `src/app/[locale]/events/page.tsx`) and
production env (`vercel env ls production`):

| # | Problem | Root cause |
|---|---------|-----------|
| 1 | Few events | Only 2 SerpApi queries/day ("Events in Ayutthaya/Bangkok"); Google Events for Ayutthaya is sparse; `cachedEvents` page query capped at 30 |
| 2 | Broken / missing images | SerpApi rows often have no image → Wikimedia backfill query is loose (title+city) → wrong or no photo; no guaranteed fallback, cards render empty |
| 3 | Not latest / not hot | No ranking signal — sorted by date only; no "this week" surface; PredictHQ key is 36 days old and its 14-day trial has likely lapsed → silently returns nothing |
| 4 | Dead config | `EVENTBRITE_API_KEY` set in prod but **no code uses it** (Eventbrite removed public event search in 2019). `EVENTPOP_API_KEY`, `TICKETMASTER_API_KEY` referenced in code but **not set in prod** |
| 5 | Eventpop integration doubtful | Code calls `GET …/events?location=Bangkok` with Bearer token; Eventpop's public API (docs.eventpop.me) is organizer-scoped — endpoint shape needs verification; today it fails silently |
| 6 | No attractions | Historical buildings around the hostel never shown on /events, although `src/lib/places.ts` already holds rich curated temple/historical data with photos |
| 7 | Inconsistent structure | `cachedEvents` (EN only, genre) vs `curatedEvents` (trilingual, category) merged ad-hoc in `event-search.ts`; no lat/lng, no distance, no source rank |

## 2. Source stack — best APIs for Thailand

**Primary (new): TAT Data API v2** — official Tourism Authority of Thailand
(`tatdataapi.io`, register free at `tourismthailand.org/developer`, `x-api-key` auth).
Endpoints: **Event List / Event Detail / Search Place / Attraction Detail / Recommended
Routes**. Government-maintained, trilingual (TH/EN — verify ZH per-record), official
images, covers exactly our niche: Thai festivals + Ayutthaya historical attractions.
This is the single best events+attractions API for Thailand. Action: register key NOW
(manual approval can take days — longest lead-time item).

**Keep: SerpApi Google Events** (`SERPAPI_KEY`, in prod, free 100 searches/mo).
Google aggregates Ticketmelon, Eventpop, Zipevent listings — best "hot in Bangkok this
week" signal available without paid contracts. Expand from 2 to 3 rotating queries/day
(≈90/mo, inside quota): `Events in Ayutthaya`, `Events in Bangkok this week`, rotating
third (`concerts|exhibitions|markets in Bangkok`).

**Keep: Bandsintown** (`BANDSINTOWN_APP_ID`, in prod, free) — concerts with artist images.

**Demote: PredictHQ** — no images, trial likely expired; keep adapter behind key check
only as optional rank enrichment. Do not depend on it.

**Remove: Eventbrite key** (no API behind it) and **Ticketmaster path** (≈zero Thailand
inventory; Thai market uses Ticketmelon/Eventpop which have no public search APIs —
their events reach us via SerpApi).

**Verify-or-drop: Eventpop direct** — check `docs.eventpop.me` public API scope with the
key; if organizer-only, delete `eventpop.ts` (SerpApi already surfaces Eventpop events).

**Attractions (historical buildings):** TAT Search Place (geo 14.3570115,100.5777252, radius
~5 km, category attraction/temple) merged with existing curated `places.ts` entries and
already-cached Google Places photos/ratings (`cachedPlaceDetails`, places cron).

## 3. Unified data structure (consistency)

One normalized shape for every card (extend `UnifiedEvent` in `event-search.ts`, add
columns to `cached_events` via Drizzle migration):

```ts
type UnifiedEvent = {
  id: string                      // `${source}-${externalId}`
  source: 'tat' | 'serpapi' | 'bandsintown' | 'admin' | 'predicthq'
  title: { en: string; th?: string; zh?: string }
  description?: { en?: string; th?: string; zh?: string }
  category: 'festival' | 'cultural' | 'concert' | 'market'
          | 'exhibition' | 'sports' | 'nightlife' | 'other'   // normalized enum
  venue: string
  city: string
  lat?: number; lng?: number
  distanceKm?: number             // from hostel (14.3570115, 100.5777252)
  eventDate: Date; endDate?: Date
  imageUrl: string                // NEVER null after pipeline (see §4)
  imageSource: 'source' | 'wikimedia' | 'fallback'
  ticketUrl?: string; priceMin?: number
  hotScore: number                // see §5
  lastSeenAt: Date                // dropped from page if not re-seen in 7 days (stale guard)
}
```

Dedup key: `slugify(title.en) + eventDate.toDateString()` across sources (TAT wins, then
admin, then SerpApi, then Bandsintown).

## 4. Image pipeline — zero broken images

1. Source image (TAT official / Bandsintown artist / SerpApi thumbnail), validated with a
   HEAD request in the cron; 404/timeout → null.
2. Wikimedia backfill (existing) with stricter query (title + venue, not city).
3. **Guaranteed fallback**: local brand-toned category photos
   (`public/photos/events/{festival,concert,market,cultural,default}.webp` — reuse
   existing temple/outlook shots + 2–3 licensed festival photos). Card never renders
   imageless.
4. `next.config.ts` `remotePatterns`: add TAT CDN host(s) after first sync reveals them.
5. Nightly: re-validate stored imageUrls; demote dead ones to fallback.

## 5. "Hot & latest" ranking

`hotScore = startsWithin14d*40 + startsWithin30d*20 + hasTicketUrl*15 + hasSourceImage*10
+ sourceWeight (tat 15, serpapi 10, bandsintown 8) + isAyutthaya*20`.
Page surfaces: hero = next big Ayutthaya festival (countdown), "Hot this week" rail =
top hotScore, then month-grouped list. `lastSeenAt` guard kills stale rows.

## 6. Page redesign (attract + convert)

- **Hero**: next major festival with countdown + official image (replaces lantern-dot hero).
- **Hot this week** horizontal rail (mobile snap-scroll, same pattern as ToursSection).
- **Filters**: All · Ayutthaya · Bangkok day-trip · Festivals · Concerts; month headers.
- **NEW "Ancient city around the corner"** section: 6–8 historical buildings/temples
  (TAT attractions ∪ places.ts) with photo, distance from hostel, open hours, link to
  `/plan-around` and `/tours` (conversion path).
- Consistent card anatomy: image / category chip / date badge / venue + distanceKm /
  price / CTA (tickets ↗ or "plan around this").
- Event JSON-LD per item + OG image (SEO traffic = "attract users to browse").
- Designed empty/error states; trilingual via existing `messages/*` (TAT supplies TH;
  ZH falls back to EN where TAT lacks it).
- Keep flights tab as-is.

## 7. Ops / production checklist

- [ ] Register TAT key → add `TAT_API_KEY` (Dev/Preview/Prod) + zod entry in `env.ts`
- [ ] Remove `EVENTBRITE_API_KEY` from prod env; delete Ticketmaster path or flag off
- [ ] Cron: per-source result counts logged (`events.sync_summary`) + Axiom alert when
      upserted == 0 two runs in a row
- [ ] `housekeeping` cron: purge events with `lastSeenAt > 7d` past, expired rows
- [ ] Rate budget: SerpApi ≤ 90/mo, TAT per published quota (check at registration),
      Bandsintown free
- [ ] Page cache: keep `unstable_cache` 1 h
- [ ] Tests (TDD): unit parsers per source from fixture JSON (`tests/fixtures/events/`);
      hotScore + dedupe pure-function tests; integration: cron upsert/dedupe/TTL on pg-mem;
      e2e: page loads 3 locales, every card has an image, filter works, axe clean
- [ ] Verify on chromium + webkit (mobile-first), Lighthouse on /events

## 8. Phases (PIV)

| Phase | Work | Validation |
|---|---|---|
| **0. Unblock** (now) | Register TAT key; verify Eventpop API scope; confirm PredictHQ plan state | Keys in hand; source matrix final |
| **1. Stabilize** (~½ day) | Guaranteed image fallback; stricter Wikimedia query; remove dead sources; expand SerpApi queries; sync_summary logging | Cron run upserts >0 from ≥2 sources; zero imageless cards in e2e |
| **2. TAT + unified model** (~1–1½ days) | TAT events+attractions adapters (TDD on fixtures); schema migration (lat/lng, hotScore, lastSeenAt, imageSource); dedupe | Unit+integration green; DB shows TAT rows trilingual |
| **3. Page redesign** (~1–1½ days) | Hero countdown, hot rail, filters, attractions section, JSON-LD, card overhaul | e2e + axe + both engines screenshots; Lighthouse ≥90 |
| **4. Ship** (~½ day) | Env prod updates, deploy, watch first cron, Axiom alert wired | Prod /events shows ≥25 events w/ images; cron summary clean |

## 9. Risks

- **TAT key approval latency** (manual) — registered in Phase 0 to absorb wait.
- TAT ZH coverage uncertain → ZH falls back to EN strings (acceptable; page chrome stays ZH).
- Eventpop public API may be organizer-only → drop adapter (no coverage loss; SerpApi carries it).
- SerpApi free quota — query rotation stays ≤ 90/mo; upgrade only if needed.

## Sources

- [TAT Data API](https://tatdataapi.io/en) · [TAT API V2 OAS3 reference](https://tatdataapi.io/documents/api-reference/web-api-v2) · [TAT developer registration](https://www.tourismthailand.org/developer) · [TAT Developer Portal](https://developers.tourismthailand.org/console)
- [Eventpop API docs](https://docs.eventpop.me/) · [eventpop/docs on GitHub](https://github.com/eventpop/docs)
- [PredictHQ pricing](https://www.predicthq.com/pricing) · [PredictHQ 14-day trial → Free plan](https://www.predicthq.com/support/learn-about-our-trial)
- [Ticketmaster Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/) (rejected — no TH inventory)
- [TAT 2026 event-tourism strategy](https://www.nationthailand.com/blogs/news/tourism/40058068) · [TAT Newsroom](https://www.tatnews.org/)
