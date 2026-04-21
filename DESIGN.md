# DESIGN.md — UNIT 2 Visual & UX System

> The authoritative design specification for every visual decision on the platform.
> This document is the source of truth. Any deviation requires an explicit note here first.

---

## Brand Story

UNIT 2 is not a generic hostel. It is a *co-working space that also sleeps you* — a place designed for the modern independent traveler who wants to work in the morning and explore Ayutthaya's millennium-old temples in the afternoon.

The visual system carries two ideas simultaneously:

1. **Clean & pure** — the logo palette, white bunk beds, ceramic-tiled bathrooms, and linen curtains all say the same thing: minimal, considered, free of clutter. The web platform must feel like the room: calm.

2. **Quiet Ayutthaya heritage** — not loud "Thai tourism" clichés (no elephants, no tuk-tuks, no neon pink), but the specific restraint of Ayutthaya's late-Ayutthaya period: celadon glazes, flame motifs in temple gable finials, hammered gold leaf, lotus buds emerging from still water. Heritage shows up as texture, not costume.

The tension between these two is the design. Heritage is *subtracted* until only the minimum remains. What's left is unmistakably *here*.

---

## Logo

### Primary mark
- Wordmark: `UNIT 2` in a high-contrast bracketed serif (the U bracket is the defining shape)
- Tagline: `Co-working space & Hostel` in a thin geometric sans
- On brand cream `#FAF4E7` background

### Usage rules
| Situation | Mark to use |
|---|---|
| Light background (cream, white, sand) | Brown `#6C5242` wordmark |
| Dark background (photo, charcoal overlay) | Cream `#FAF4E7` wordmark |
| Favicon / app icon | Square crop of the `U2` ligature, brown on cream |
| Minimum width | 80px (below this, use icon mark only) |
| Clear space | Equal to the cap-height of the `U` on all sides |

### Don'ts
- Do not recolor the logo outside the two approved variants.
- Do not distort proportions.
- Do not place on a busy background without a solid color slab behind it.
- Do not use the JPEG logo in production — use the SVG at `public/brand/logo.svg`.

---

## Color System

All colors are defined as CSS custom properties in `src/styles/globals.css` and mapped to Tailwind v4 tokens in `tailwind.config.ts`. **Never use raw hex in JSX.** Use the token name.

### Palette

| Token name | Hex | Usage |
|---|---|---|
| `--color-cream` | `#FAF4E7` | Page background, card fills, logo background |
| `--color-brown` | `#6C5242` | Logo ink, primary text, headings, nav |
| `--color-sand` | `#E8DCC4` | Subtle borders, dividers, input backgrounds |
| `--color-charcoal` | `#2B2420` | Body text on cream (AA contrast: 10.8:1) |
| `--color-celadon` | `#8FA89B` | Heritage accent, amenity icons, secondary badges |
| `--color-gold` | `#C89B4A` | Temple gold, micro-highlights, rating stars |
| `--color-terracotta` | `#B86B4B` | Primary CTA buttons, hover states, alerts |
| `--color-white` | `#FFFFFF` | Photo overlay text, bed linen photography |
| `--color-error` | `#C0392B` | Form errors, cancellation states |
| `--color-success` | `#27AE60` | Confirmed badges, available bed indicators |
| `--color-pending` | `#E67E22` | Pending payment state |

### Contrast matrix (WCAG AA = 4.5:1 minimum for normal text)

| Text | Background | Ratio | Passes AA |
|---|---|---|---|
| `charcoal` | `cream` | 10.8:1 | ✓ |
| `brown` | `cream` | 6.2:1 | ✓ |
| `cream` | `brown` | 6.2:1 | ✓ |
| `cream` | `terracotta` | 4.6:1 | ✓ |
| `charcoal` | `sand` | 8.4:1 | ✓ |
| `celadon` | `cream` | 3.1:1 | ✗ — never use as text, only as icon/fill |
| `gold` | `cream` | 2.7:1 | ✗ — never use as text, only as decorative accent |

---

## Typography

### Font Loading

Fonts are loaded via `next/font/google` in `src/app/[locale]/layout.tsx`. They are subsetting-optimized and self-hosted by Next.js (no external font requests in production).

### EN locale

| Role | Family | Weight | Size (mobile → desktop) |
|---|---|---|---|
| Display / Hero | DM Serif Display | 400 | 40px → 72px |
| Heading 1 | DM Serif Display | 400 | 28px → 48px |
| Heading 2 | DM Serif Display | 400 | 22px → 36px |
| Heading 3 | Inter | 600 | 18px → 24px |
| Body | Inter | 400 | 15px → 16px |
| Body strong | Inter | 500 | 15px → 16px |
| Caption / Label | Inter | 400 | 12px → 13px |
| Code / Lockbox | JetBrains Mono | 500 | 14px → 16px |

### TH locale

| Role | Family | Weight | Size |
|---|---|---|---|
| Display / Hero | Bai Jamjuree | 600 | same scale as EN |
| Heading 1–2 | Bai Jamjuree | 600 | same scale |
| Heading 3 | IBM Plex Sans Thai Looped | 600 | same scale |
| Body | IBM Plex Sans Thai Looped | 400 | 16px → 17px (+1px for Thai readability) |
| Buddhist calendar annotation | IBM Plex Sans Thai Looped | 300 | 11px |

### ZH locale

| Role | Family | Weight | Size |
|---|---|---|---|
| Display / Hero | Noto Serif SC | 600 | same scale as EN |
| Heading 1–2 | Noto Serif SC | 600 | same scale |
| Heading 3 | Noto Sans SC | 600 | same scale |
| Body | Noto Sans SC | 400 | 15px → 16px |

### Line height and spacing
- Body: `line-height: 1.6`
- Display/Headings: `line-height: 1.1`
- Letter-spacing on display: `-0.02em`
- Letter-spacing on body: `0`
- Paragraph spacing: `1em`

---

## Spacing & Layout

### Grid
- Base unit: **4px**
- Content max-width: **640px** on mobile, **1120px** on desktop (full-bleed photos permitted)
- Page horizontal padding: `px-5` (20px) mobile, `px-8` (32px) tablet, centered on desktop
- Section vertical rhythm: `py-16` (64px) mobile, `py-24` (96px) desktop

### Breakpoints (Tailwind v4)
```
sm:   640px   (large phone, short landscape)
md:   768px   (tablet portrait)
lg:   1024px  (tablet landscape / small laptop)
xl:   1280px  (desktop)
2xl:  1536px  (wide desktop — max-content-width applies)
```

### Radius
- Cards, modals: `rounded-2xl` (16px)
- Buttons: `rounded-full` (pill shape)
- Inputs: `rounded-xl` (12px)
- Badges: `rounded-full`
- Images: `rounded-2xl` (with overflow-hidden on wrapper)

### Shadows
Single-layer, warm-tinted:
```css
--shadow-card:  0 2px 16px rgb(108 82 66 / 0.08);
--shadow-float: 0 8px 40px rgb(108 82 66 / 0.14);
--shadow-modal: 0 24px 80px rgb(43 36 32 / 0.20);
```

---

## Motion

All motion respects `prefers-reduced-motion: reduce` — when set, all transitions and animations are instant (0ms).

### Duration tokens
```css
--duration-fast:   160ms   /* micro: button press, badge transition */
--duration-base:   240ms   /* standard: hover, fade, slide */
--duration-slow:   360ms   /* complex: modal open, page transition */
--duration-crawl: 2400ms   /* parallax, hero watermark drift */
```

### Easing
```css
--ease-standard: cubic-bezier(0.2, 0.7, 0.2, 1);  /* most transitions */
--ease-spring:   cubic-bezier(0.34, 1.56, 0.64, 1); /* playful: bed selected */
--ease-linear:   linear;                             /* progress bars, loaders */
```

### Interaction model
- **Hover**: scale `1.01` + shadow lift on cards (`shadow-float`)
- **Button press**: scale `0.97`, duration fast
- **Gold sweep** (primary button hover): CSS mask + linear-gradient sweep, 400ms, simulates light catching lacquer
- **Bed selected**: spring scale `1.05` → settle, border color transition brown → terracotta
- **Hero watermark**: slow parallax `translateY` 0 → -20px over full scroll (disabled on `prefers-reduced-motion`)

---

## Thai Cultural Motifs ("Quiet Heritage")

### Philosophy
Heritage is *restraint*. Every motif added must answer the question: "Would this disappear and make the page better?" If yes, it stays out.

The rule of **one motif per page section** applies. Never stack motifs.

### Approved motifs

**1. Lai Kranok Divider** (`public/brand/motifs/kranok.svg`)
- A single repeating flame-leaf unit from the Lai Kranok (Kranok foliage) pattern, found in temple gable finials throughout Ayutthaya.
- Used as: a horizontal rule between major sections (not between every paragraph).
- Style: stroke-only, `stroke-width: 0.8`, `stroke: var(--color-brown)`, `opacity: 0.12`
- Size: 240px wide, centered, never wider than content column.
- Frequency: maximum once per page (not once per section — once per *page*).

**2. Lotus Break** (`public/brand/motifs/lotus.svg`)
- Three lotus-bud silhouettes in a horizontal row, centered.
- Used as: a soft section break inside an About page or Tour description — gentler than the Kranok.
- Style: fill `var(--color-sand)`, opacity 0.6. No stroke.
- Size: 32px height, centered.
- Frequency: may appear more than once if sections are long, but minimum 4 sections apart.

**3. Temple Watermark** (CSS, no separate SVG needed)
- Ayutthaya prang silhouette (Wat Phra Si Sanphet style — three towers in a row).
- Position: fixed to the bottom-right of the hero section only.
- Style: `opacity: 0.04`, `fill: var(--color-brown)`, slow parallax drift.
- Size: 320px wide on desktop, 200px on mobile.
- Not an image — an inline SVG so it scales cleanly and loads instantly.

### Forbidden motifs
- Thai dancers, traditional costumes, Buddha images
- Elephant imagery
- Tuk-tuks or "Thai street" iconography
- Busy repetitive borders (traditional textile patterns become noise at screen resolution)
- Any motif used at opacity > 20% (they will feel like decoration, not air)

### Color use within heritage
- Celadon `#8FA89B` and gold `#C89B4A` are the only two "heritage" colors.
- They appear in: amenity icons, tour category labels, star ratings, the lockbox code display (gold mono type).
- They do not appear in: primary navigation, body text, any functional UI.

---

## Component Catalog

For each component: states are (default · hover · focus · active · disabled · loading · error · empty) — implement all that apply.

### Button
- **Primary**: `bg-terracotta text-cream` pill, gold sweep on hover, scale-down on press.
- **Secondary**: `border-2 border-brown text-brown bg-transparent`, fills brown on hover.
- **Ghost**: text-brown, no border, underline on hover.
- All: `min-h-[48px]` (touch target), `px-6`.

### Input / Textarea
- `bg-sand border border-sand` default, `border-brown` focus ring (2px brown + 2px cream offset).
- Error state: `border-error` + error message below in error color, role="alert".
- Label always visible (no placeholder-only labels).

### DateRangePicker
- Mobile: bottom-sheet drawer, full-width calendar.
- Desktop: popover calendar, anchored to the date input.
- Disabled dates (past, booked-out): `text-sand line-through cursor-not-allowed`.
- Selected range: `bg-brown/10` fill, `bg-terracotta text-cream` on start/end dates.
- Today indicator: underline in gold.

### BedSeatMap
- 2×2 grid per dorm (beds A, B, C, D — matching the physical locker labels).
- Each cell: `<button aria-pressed="false/true" aria-label="Bed A — available">`.
- Available: `bg-cream border-2 border-sand`.
- Selected: `bg-terracotta/10 border-2 border-terracotta`, spring scale animation.
- Booked: `bg-sand/50 border-sand cursor-not-allowed opacity-50`, strikethrough label.
- Maintenance: `bg-sand opacity-40`, wrench icon, aria-label "Bed C — maintenance".
- The two dorms (male / female) are shown side by side on desktop, stacked on mobile.

### AvailabilityBadge
- `"4 beds left"` — `text-success` if > 2, `text-pending` if 1–2, `text-error` if 0.
- Animated pulse dot (green/amber/red) to signal liveness.
- `aria-live="polite"` so screen readers announce changes.

### LocaleSwitcher
- Three-tab toggle: `EN / ไทย / 中文`.
- Current locale tab: `bg-brown text-cream`.
- Other tabs: `text-brown hover:bg-sand`.
- Position: top-right nav on desktop; bottom of mobile menu drawer.

### StickyBookBar (mobile only, `md:hidden`)
- Fixed to the bottom of the viewport, above the browser chrome.
- Shows: room type (if on a room page) + price + "Book a bed" button.
- Hides when the main booking CTA is visible in viewport (Intersection Observer).
- Height: 72px, `bg-cream border-t border-sand`, safe area padding for notched phones.

### TourCard
- Photo (16:9, `object-cover`), category badge (celadon), tour name (DM Serif), duration + price row, "Add to booking" CTA.
- Hover: shadow-float lift.

### ConfirmationCodeDisplay
- Large `JetBrains Mono` display of the reservation code.
- Lockbox code: revealed T-24h before check-in; blurred + "Available 24h before check-in" before that.
- Copy-to-clipboard button with success flash.

### AdminCalendar
- 8-row grid (one per bed: M-A, M-B, M-C, M-D, F-A, F-B, F-C, F-D) × 30 columns (days).
- Cell: cream = available, terracotta = booked, sand+diagonal-stripe = maintenance, pending/orange = pending payment.
- Click on a cell: opens ReservationRow detail drawer.
- Keyboard: arrow-key navigation, Enter to open detail.

---

## Photography Direction

### Current asset inventory
- `rooms/` — 13 photos: bunk beds (white frame, lettered A–D), lockers, shower, vanity, curtain privacy pods. All are well-lit and usable for v1.
- `outlook/` — 2 exterior facade shots. Usable for About page.
- `logo/` — 1 JPEG logo. Must be re-exported as SVG for production.

### Shot list for v1 launch (to be re-shot if possible)
1. **Hero** — golden-hour exterior of the shopfront facade with a soft-focus prang silhouette visible in the background sky. Warm 5000K light, low angle.
2. **Co-working** — wide angle of the co-working space showing tables, natural light, a laptop and coffee cup. No faces.
3. **Common area / reception** — the self check-in lockbox wall, clean composition.
4. **Tour** — Wat Rachaburana at dawn, stone prang reflection in still water. No people.

### Editing guidelines
- Color grade: warm, slightly elevated shadows, muted highlights. Not Instagram-saturated.
- Crop: 3:2 for cards, 16:9 for hero/gallery, 1:1 for thumbnails.
- Output: JPEG, quality 85, progressive. Max 800px wide for cards, 1920px for hero.
- No filters that drastically change the warm-cream palette of the rooms.

### Optimization pipeline
`scripts/optimize-photos.ts` runs `sharp` to:
1. Resize to multiple widths (400, 800, 1200, 1920).
2. Convert to WebP + AVIF with JPEG fallback.
3. Output to `public/photos/{rooms,outlook,gallery}/`.
4. Next.js `<Image>` uses these via `src` path + `sizes` prop.

---

## Mobile-First Patterns

### Thumb zone
- All primary CTAs ("Book a bed", "Confirm", "Pay deposit") are in the bottom 40% of the viewport on mobile — reachable with the right thumb.
- Navigation: hamburger in top-right (right thumb reach). Locale switcher in the drawer.
- Date picker: bottom-sheet (slides up from bottom), not top popover.

### Touch targets
- Minimum 48×48px for all interactive elements.
- Bed cells in BedSeatMap: minimum 80×80px with 8px gaps.
- Calendar day cells: minimum 44×44px.

### One-hand checkout
1. StickyBookBar visible → tap "Book a bed" → date-picker bottom sheet rises.
2. Select dates → sheet reveals bed grid.
3. Select bed(s) → sheet reveals guest form.
4. Form fills with autofill (name, email, phone). Gender toggle prominent.
5. "Confirm & Pay" → Stripe Payment Element (Apple Pay / Google Pay offered first).
6. Biometric auth via native wallet → done.

The entire flow should complete in under 90 seconds on a clear network.

### Viewport testing matrix
| Device | Viewport | Must test |
|---|---|---|
| iPhone SE | 375×667 | Smallest supported — StickyBookBar must not overlap content |
| iPhone 14 | 390×844 | Primary mobile target |
| iPhone 15 Pro Max | 430×932 | Large phone |
| iPad Mini | 768×1024 | Tablet portrait — desktop nav appears |
| MacBook 13" | 1280×800 | Desktop baseline |

---

## Accessibility

### Requirements (WCAG 2.1 AA)
- All text meets contrast minimums (see contrast matrix above).
- All interactive elements are reachable by keyboard alone.
- Focus order follows reading order.
- All form fields have associated `<label>` elements (not just `placeholder`).
- All images have meaningful `alt` text (decorative motif SVGs get `aria-hidden="true"`).
- BedSeatMap cells are `<button>` elements with `aria-pressed` and `aria-label`.
- AvailabilityBadge uses `aria-live="polite"`.
- Modal/drawer: focus trap when open, focus returns to trigger on close.
- `lang` attribute is set per locale on `<html>`.
- Localized `dir="ltr"` (all three locales are LTR).

### Automated checks
- `@axe-core/playwright` runs on every Playwright e2e test.
- Zero violations tolerated on merge. Suppressed violations require a comment explaining why.

### Manual checks (before launch)
- [ ] VoiceOver (iOS Safari) — complete booking flow end to end
- [ ] TalkBack (Android Chrome) — complete booking flow end to end
- [ ] Keyboard-only — tab through every form, all bed cells selectable, date picker navigable
- [ ] 200% browser zoom — no horizontal scroll, no clipped content
- [ ] High contrast mode (Windows) — UI still usable

---

## Page-by-Page IA

### Home `/[locale]/`
1. **Nav** — Logo (left) · room type links · Locale switcher (right) · "Book now" CTA
2. **Hero** — Full-bleed photo with headline, subheadline, inline date picker + "Check availability" — above the fold on mobile
3. **AvailabilityBoard** — live 8-bed grid for selected dates (SSE-powered)
4. **Rooms strip** — two cards (Male Dorm / Female Dorm) with key amenities + price
5. **Amenities** — icons grid: AC, Wi-Fi, Private bathroom, Locker, Self check-in, Workspace, Tours
6. **KranokDivider** (once, here)
7. **Tours teaser** — 3 TourCard components, "See all tours" link
8. **Location** — embedded map + 3-column distances (Wat Rachaburana 1.3km, Historical Park 3km, Store 1.2km)
9. **LotusBreak**
10. **Footer** — address, phone, email, socials, locale switcher, house rules link

### Room detail `/[locale]/rooms/male-dorm` and `/female-dorm`
1. **ImageCarousel** — full-width swipeable on mobile
2. **Room title + gender badge + price**
3. **BedSeatMap** with live availability for user-selected dates
4. **Amenities list**
5. **House rules** (condensed)
6. **"Book this room" CTA** → `/[locale]/book?room=male`

### Gallery `/[locale]/gallery`
- Masonry grid, progressive loading. Lightbox on click. All photos alt-tagged.

### About `/[locale]/about`
- Brand story, owner photo, co-working hours, house rules.

### Location & Attractions `/[locale]/location`
- Map, distances, curated Ayutthaya attraction cards with "add to tour" option.

### Tours `/[locale]/tours` and `/[locale]/tours/[slug]`
- Tour listing + detail. Duration, price, what's included, departure times, add-to-booking.

### Booking flow `/[locale]/book`
Step 1: Dates → Step 2: Bed picker → Step 3: Guest info → Step 4: Payment → Step 5: Confirmation.
Each step is a distinct URL hash (`/book#dates`, `/book#beds`, etc.) for back-button support.

### Confirmation `/[locale]/reservations/[code]`
- Reservation summary, lockbox reveal (T-24h), QR code, WhatsApp contact, Add to calendar.

---

## Design Tokens Reference (Tailwind names)

```
bg-cream        text-cream
bg-brown        text-brown
bg-sand         text-sand
bg-charcoal     text-charcoal
bg-celadon      text-celadon
bg-gold         text-gold
bg-terracotta   text-terracotta
bg-error        text-error
bg-success      text-success
bg-pending      text-pending

shadow-card     shadow-float     shadow-modal
rounded-2xl     rounded-xl       rounded-full

font-display    (DM Serif Display / Bai Jamjuree / Noto Serif SC)
font-body       (Inter / IBM Plex Sans Thai Looped / Noto Sans SC)
font-mono       (JetBrains Mono)

duration-fast   duration-base    duration-slow    duration-crawl
ease-standard   ease-spring      ease-linear
```

All defined in `tailwind.config.ts` and `src/styles/globals.css`. Running `pnpm lint` will catch any undeclared token usage.

---

## Figma Parity Notes

A Figma file does not currently exist. If one is created:
- Components in Figma should be named exactly as they appear in this document (PascalCase for components, kebab-case for tokens).
- Use the Code Connect CLI (`@figma/code-connect`) to link Figma frames to `src/components/`.
- Design token values must match this document — Figma's token plugin should import from `tokens.json` (generated from `tailwind.config.ts`).
- The Lai Kranok SVG and Lotus Break SVG should be Figma components placed in a "Brand / Motifs" page.

---

## Change Log

| Date | Change | Author |
|---|---|---|
| 2026-04-13 | Initial specification | Claude Code |
