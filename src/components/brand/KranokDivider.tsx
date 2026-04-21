import { cn } from '@/lib/utils'

interface KranokDividerProps {
  className?: string
}

// Static JSX hoisted outside component — rendering-hoist-jsx
const dividerSvg = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 240 24"
    fill="none"
    aria-hidden="true"
    className="w-60 text-brown opacity-[0.12]"
  >
    <path d="M120 20 C120 20 112 12 112 6 C112 2 116 0 120 0 C124 0 128 2 128 6 C128 12 120 20 120 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M96 20 C96 20 88 12 88 6 C88 2 92 0 96 0 C100 0 104 2 104 6 C104 12 96 20 96 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M72 20 C72 20 64 12 64 6 C64 2 68 0 72 0 C76 0 80 2 80 6 C80 12 72 20 72 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M48 20 C48 20 40 12 40 6 C40 2 44 0 48 0 C52 0 56 2 56 6 C56 12 48 20 48 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M24 20 C24 20 16 12 16 6 C16 2 20 0 24 0 C28 0 32 2 32 6 C32 12 24 20 24 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M144 20 C144 20 136 12 136 6 C136 2 140 0 144 0 C148 0 152 2 152 6 C152 12 144 20 144 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M168 20 C168 20 160 12 160 6 C160 2 164 0 168 0 C172 0 176 2 176 6 C176 12 168 20 168 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M192 20 C192 20 184 12 184 6 C184 2 188 0 192 0 C196 0 200 2 200 6 C200 12 192 20 192 20Z" stroke="currentColor" strokeWidth="0.8" />
    <path d="M216 20 C216 20 208 12 208 6 C208 2 212 0 216 0 C220 0 224 2 224 6 C224 12 216 20 216 20Z" stroke="currentColor" strokeWidth="0.8" />
    <line x1="8" y1="20" x2="232" y2="20" stroke="currentColor" strokeWidth="0.5" />
  </svg>
)

/**
 * Lai Kranok divider — used at most ONCE per page.
 * Stroke-only flame motif from Ayutthaya temple gable finials.
 * DESIGN.md §Thai Cultural Motifs
 */
export function KranokDivider({ className }: KranokDividerProps) {
  return (
    <div
      className={cn('flex justify-center items-center py-12', className)}
      role="separator"
      aria-hidden="true"
    >
      {dividerSvg}
    </div>
  )
}
