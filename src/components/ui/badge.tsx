import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-body font-medium transition-colors',
  {
    variants: {
      variant: {
        default:     'bg-sand text-charcoal',
        success:     'bg-success/10 text-success',
        pending:     'bg-pending/10 text-pending',
        error:       'bg-error/10 text-error',
        gold:        'bg-gold/15 text-brown',
        celadon:     'bg-celadon/20 text-charcoal',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}
