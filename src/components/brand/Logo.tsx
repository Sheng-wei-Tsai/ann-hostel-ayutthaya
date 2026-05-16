import Image from 'next/image'
import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  /** 'dark' = full-colour on light bg (default). 'light' = inverted for dark backgrounds. */
  variant?: 'dark' | 'light'
}

export function Logo({ className, variant = 'dark' }: LogoProps) {
  return (
    <div className={cn('relative shrink-0', className)}>
      <Image
        src="/brand/logo-transparent.webp"
        alt="UNIT 2 Co-working Space & Hostel"
        width={500}
        height={500}
        className={cn(
          'w-full h-auto',
          variant === 'light' && 'brightness-0 invert'
        )}
        priority
      />
    </div>
  )
}
