import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  variant?: 'dark' | 'light'
}

/**
 * Inline SVG of three Ayutthaya-style prangs (corn-cob towers).
 * Replaces the PNG logo — no network request, no broken-image risk.
 * Uses currentColor so it inherits the parent's text colour.
 */
export function BrandMark({ className, variant = 'dark' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 40"
      fill="none"
      aria-hidden="true"
      className={cn(
        'shrink-0',
        variant === 'light' ? 'text-cream' : 'text-brown',
        className
      )}
    >
      {/* ── Left prang (shorter) ──────────────────────────────────── */}
      <path
        d="
          M 4.5 17
          L 2.5 22  L 1.5 26  L 2 30
          L 1 32    L 1 38
          L 8 38    L 8 32    L 7 30
          L 7.5 26  L 6.5 22
          Z
        "
        fill="currentColor"
        opacity="0.55"
      />
      {/* left prang finial */}
      <polygon
        points="4.5,11 2,18 7,18"
        fill="currentColor"
        opacity="0.55"
      />

      {/* ── Centre prang (tallest) ────────────────────────────────── */}
      <path
        d="
          M 18 1
          L 15 8    L 14 12   L 12 22
          L 13 30   L 12 33   L 12 38
          L 24 38   L 24 33   L 23 30
          L 24 22   L 22 12   L 21 8
          Z
        "
        fill="currentColor"
      />
      {/* centre finial cap */}
      <polygon
        points="18,0 14.5,9 21.5,9"
        fill="currentColor"
      />
      {/* decorative ring on centre prang */}
      <rect x="13" y="20" width="10" height="1.5" rx="0.5" fill="currentColor" opacity="0.3" />
      <rect x="13.5" y="14" width="9" height="1" rx="0.5" fill="currentColor" opacity="0.25" />

      {/* ── Right prang (shorter, mirrors left) ──────────────────── */}
      <path
        d="
          M 31.5 17
          L 33.5 22  L 34.5 26  L 34 30
          L 35 32    L 35 38
          L 28 38    L 28 32    L 29 30
          L 28.5 26  L 29.5 22
          Z
        "
        fill="currentColor"
        opacity="0.55"
      />
      {/* right prang finial */}
      <polygon
        points="31.5,11 29,18 34,18"
        fill="currentColor"
        opacity="0.55"
      />

      {/* ── Ground line ──────────────────────────────────────────── */}
      <rect x="0" y="38" width="36" height="1" rx="0.5" fill="currentColor" opacity="0.2" />
    </svg>
  )
}
