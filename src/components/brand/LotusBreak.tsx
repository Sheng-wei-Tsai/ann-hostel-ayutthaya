import { cn } from '@/lib/utils'

interface LotusBreakProps {
  className?: string
}

// Hoisted static SVG — rendering-hoist-jsx
const lotusSvg = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 72 32"
    aria-hidden="true"
    className="h-8 w-auto text-sand opacity-60"
    fill="currentColor"
  >
    <ellipse cx="36" cy="20" rx="5" ry="8" />
    <path d="M36 12 C36 12 32 8 32 4 C32 1.5 34 0 36 0 C38 0 40 1.5 40 4 C40 8 36 12 36 12Z" />
    <ellipse cx="16" cy="22" rx="4" ry="7" opacity="0.75" />
    <path d="M16 15 C16 15 12 11 12 7 C12 4.5 14 3 16 3 C18 3 20 4.5 20 7 C20 11 16 15 16 15Z" opacity="0.75" />
    <ellipse cx="56" cy="22" rx="4" ry="7" opacity="0.75" />
    <path d="M56 15 C56 15 52 11 52 7 C52 4.5 54 3 56 3 C58 3 60 4.5 60 7 C60 11 56 15 56 15Z" opacity="0.75" />
  </svg>
)

/**
 * Lotus-petal section break — gentler than the Kranok, may appear
 * multiple times but with at least 4 sections spacing between uses.
 * DESIGN.md §Thai Cultural Motifs
 */
export function LotusBreak({ className }: LotusBreakProps) {
  return (
    <div
      className={cn('flex justify-center items-center py-8', className)}
      role="separator"
      aria-hidden="true"
    >
      {lotusSvg}
    </div>
  )
}
