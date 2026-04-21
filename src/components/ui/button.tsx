import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-body font-medium transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'btn-primary rounded-full text-cream',
        secondary:
          'bg-sand text-charcoal hover:bg-sand/70 rounded-full',
        outline:
          'border border-sand bg-transparent text-charcoal hover:bg-sand/30 rounded-full',
        ghost:
          'text-charcoal hover:bg-sand/40 rounded-lg',
        link:
          'text-terracotta underline-offset-4 hover:underline p-0 h-auto',
        destructive:
          'bg-error text-cream hover:bg-error/90 rounded-full',
      },
      size: {
        sm:  'h-8  px-4 text-sm',
        md:  'h-10 px-6 text-sm',
        lg:  'h-12 px-8 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { buttonVariants }
