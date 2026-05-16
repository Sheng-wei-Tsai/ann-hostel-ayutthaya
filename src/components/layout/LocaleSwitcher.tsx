'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Languages } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const locales = [
  { code: 'en', label: 'English',  short: 'EN' },
  { code: 'th', label: 'ภาษาไทย', short: 'TH' },
  { code: 'zh', label: '中文',     short: 'ZH' },
] as const

interface LocaleSwitcherProps {
  locale: string
  tone?: 'light' | 'dark'
  label: string
}

export function LocaleSwitcher({ locale, tone = 'dark', label }: LocaleSwitcherProps) {
  const pathname = usePathname()

  function getLocaleHref(targetLocale: string) {
    const segments = pathname.split('/')
    segments[1] = targetLocale
    return segments.join('/') || '/'
  }

  const current = locales.find((l) => l.code === locale)

  const triggerClass = cn(
    'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-body transition-colors',
    'focus-visible:outline-none focus-visible:ring-2',
    tone === 'light'
      ? 'text-cream/70 hover:text-cream focus-visible:ring-gold'
      : 'text-charcoal/60 hover:text-brown focus-visible:ring-brown'
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={label} className={triggerClass}>
          <Languages size={15} aria-hidden="true" />
          <span className="text-xs font-medium">{current?.short ?? locale.toUpperCase()}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((l) => (
          <DropdownMenuItem key={l.code} asChild>
            <Link
              href={getLocaleHref(l.code)}
              className={cn(
                'flex items-center justify-between w-full',
                l.code === locale && 'text-brown font-medium'
              )}
            >
              <span>{l.label}</span>
              <span className="text-xs text-charcoal/40 ml-3">{l.short}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
