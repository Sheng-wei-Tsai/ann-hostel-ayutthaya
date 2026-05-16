# UNIT 2 Brand Reference

Source: `logo/logo-2.png` (brand identity sheet)

## Colors (Tailwind tokens)

| Token | Hex | Tailwind class |
|---|---|---|
| cream-foam / cream | `#FDF8EF` | `bg-cream` `bg-cream-foam` |
| unit2-brown / brown | `#7B5E1A` | `text-brown` `bg-unit2-brown` |
| terracotta-warm / terracotta | `#9E7B5C` | `text-terracotta` `bg-terracotta-warm` |
| bronze-leaf / gold | `#C0A381` | `border-gold` `border-bronze-leaf` |
| deep-bark / charcoal | `#5A4A33` | `text-charcoal` `text-deep-bark` |
| sand | `#E8DCC4` | `bg-sand` |

## Typography

| Role | Font | Weights | Tailwind |
|---|---|---|---|
| Display / Hero H1 | UNIT2 Stencil | 400 | `font-display` |
| Section H2/H3 | Hostel Neue | 400, 600 | (use `font-sub-brand` var) |
| Body / UI | Ayutthaya Sans | 300, 500 | `font-body` |

> Font files not yet in repo. Place in `public/fonts/` then switch layout.tsx to `next/font/local`.
> CSS vars `--font-display-brand`, `--font-sub-brand`, `--font-body-brand` are pre-wired in globals.css.

## Motion (MOTION_INTENSITY = 4)

- Spring: `stiffness: 100, damping: 20`
- CSS transitions: `var(--ease-standard)` 240ms
- Tactile buttons: `:active { translate: 0 -1px }`
- No magnetic cursor, no parallax, no neon glows

## Layout (DESIGN_VARIANCE = 5)

- No 3-equal-column card grids → zigzag or 60/40 asymmetric
- Hero: cream-foam background + paper grain overlay (already in globals.css)
- Icons: Phosphor, `strokeWidth={1.5}`, `text-deep-bark`

## Rules

- **No raw hex in JSX/TSX** — use Tailwind tokens only
- **No Inter font** — use Ayutthaya Sans
- **No emojis** anywhere in components or copy
- `h-screen` → `min-h-[100dvh]`
