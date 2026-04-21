'use client'

import { Calendar, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  icsUrl: string
  googleUrl: string
  appleLabel?: string
  googleLabel?: string
}

export function AddToCalendarButtons({
  icsUrl,
  googleUrl,
  appleLabel = 'Add to Apple Calendar',
  googleLabel = 'Add to Google Calendar',
}: Props) {
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <Button asChild variant="outline" size="sm" className="gap-2">
        <a href={icsUrl} download>
          <Calendar size={15} aria-hidden="true" />
          {appleLabel}
        </a>
      </Button>
      <Button asChild variant="outline" size="sm" className="gap-2">
        <a href={googleUrl} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" />
          {googleLabel}
        </a>
      </Button>
    </div>
  )
}
