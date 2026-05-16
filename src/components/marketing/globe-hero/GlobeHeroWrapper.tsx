'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { GlobeHeroFallback } from './GlobeHeroFallback'

// Three.js globe loads client-side only — SSR and JS-disabled always show the fallback.
const GlobeHero = dynamic(() => import('./GlobeHero'), { ssr: false })

export function GlobeHeroWrapper() {
  return (
    <div className="relative">
      {/* Fallback is always rendered — provides SSR content and no-JS baseline */}
      <GlobeHeroFallback />
      {/* Globe mounts on top once JS loads; hidden until ready via CSS in GlobeHero */}
      <Suspense>
        <GlobeHero />
      </Suspense>
    </div>
  )
}
