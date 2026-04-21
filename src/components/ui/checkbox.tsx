'use client'

import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-toggle'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

// Native checkbox — Radix doesn't have a Checkbox primitive we installed.
// Using a styled native <input type="checkbox"> with a visual overlay.

export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => (
    <label
      htmlFor={id}
      className={cn(
        'flex items-start gap-2.5 cursor-pointer group',
        props.disabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <div className="relative flex items-center justify-center mt-0.5">
        <input
          type="checkbox"
          id={id}
          ref={ref}
          className="peer sr-only"
          {...props}
        />
        <div
          className={cn(
            'h-4 w-4 shrink-0 rounded border border-sand bg-cream',
            'transition-colors duration-fast',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-brown peer-focus-visible:ring-offset-1',
            'peer-checked:bg-brown peer-checked:border-brown',
          )}
        />
        <Check
          className="absolute h-3 w-3 text-cream opacity-0 peer-checked:opacity-100 transition-opacity duration-fast pointer-events-none"
          strokeWidth={3}
        />
      </div>
      {label && (
        <span className="text-sm font-body text-charcoal/70 leading-snug">
          {label}
        </span>
      )}
    </label>
  )
)
Checkbox.displayName = 'Checkbox'
