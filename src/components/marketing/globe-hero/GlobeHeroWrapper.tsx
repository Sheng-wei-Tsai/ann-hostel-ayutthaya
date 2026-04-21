'use client'

import dynamic from 'next/dynamic'
import { GlobeHeroFallback } from './GlobeHeroFallback'

const GlobeHero = dynamic(() => import('./GlobeHero'), {
  ssr: false,
  loading: () => <GlobeHeroFallback />,
})

export function GlobeHeroWrapper() {
  return <GlobeHero />
}
