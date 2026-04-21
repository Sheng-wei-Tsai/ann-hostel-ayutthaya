'use client'

import { useRef, useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { GlobeScene } from './GlobeScene'
import { TempleParallaxLayers } from './TempleParallaxLayers'
import { useScrollProgress } from './useScrollProgress'
import { useDeviceCapability } from './useDeviceCapability'
import { GlobeHeroFallback } from './GlobeHeroFallback'
import { useOverlayOpacity } from './useOverlayOpacity'
import { MousePointer2, Hand } from 'lucide-react'

// Phase text that fades in/out based on scroll progress
function PhaseOverlay({
  progress,
  phase,
  children,
}: {
  progress: React.RefObject<number>
  phase: 1 | 2
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useOverlayOpacity(ref, progress, phase)
  return (
    <div
      ref={ref}
      className="absolute inset-0 flex flex-col items-center justify-center z-10 px-8 text-center pointer-events-none"
      style={{ opacity: 0 }}
    >
      {children}
    </div>
  )
}

// "Drag to explore" hint — fades out once user interacts
function InteractionHint({ isMobile }: { isMobile: boolean }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const hide = () => setVisible(false)
    window.addEventListener('mousedown', hide, { once: true })
    window.addEventListener('touchstart', hide, { once: true })
    const t = setTimeout(hide, 6000)
    return () => {
      window.removeEventListener('mousedown', hide)
      window.removeEventListener('touchstart', hide)
      clearTimeout(t)
    }
  }, [])

  if (!visible) return null

  const Icon = isMobile ? Hand : MousePointer2

  return (
    <div
      className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none"
      style={{ animation: 'fadeInUp 0.6s ease 1.5s both' }}
    >
      <div className="flex items-center gap-2 bg-charcoal/40 backdrop-blur-sm rounded-full px-4 py-2 border border-cream/20">
        <Icon size={14} className="text-cream/70" />
        <span className="text-xs font-body text-cream/70">
          {isMobile ? 'Drag to spin · Pinch to zoom' : 'Drag to spin · Scroll to zoom in'}
        </span>
      </div>
    </div>
  )
}

export default function GlobeHero() {
  const containerRef       = useRef<HTMLDivElement>(null)
  const progressRef        = useScrollProgress(containerRef)
  const isUserInteracting  = useRef(false)
  const { canRender3D, textureSize, sphereSegments, isMobile } = useDeviceCapability()

  const t     = useTranslations('home.globeHero')
  const tHero = useTranslations('home.hero')

  if (!canRender3D) {
    return <GlobeHeroFallback />
  }

  return (
    <>
      {/* Inline style for the fade-in-up animation */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translate(-50%, 12px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>

      <div ref={containerRef} className="relative" style={{ height: '300vh' }}>
        {/* Sticky viewport — pinned for the full 300vh scroll */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">

          {/* 3D Globe canvas */}
          <div className="absolute inset-0">
            <GlobeScene
              progress={progressRef}
              isUserInteracting={isUserInteracting}
              textureSize={textureSize}
              sphereSegments={sphereSegments}
            />
          </div>

          {/* Phase 1 overlay — Discover Ayutthaya */}
          <PhaseOverlay progress={progressRef} phase={1}>
            <h2 className="font-display text-4xl md:text-6xl text-cream leading-tight mb-4 drop-shadow-lg">
              {t('discoverTitle')}
            </h2>
            <p className="font-body text-base md:text-lg text-cream/70 max-w-md drop-shadow-md">
              {t('discoverSubtitle')}
            </p>
          </PhaseOverlay>

          {/* Phase 2 overlay — Ancient Capital */}
          <PhaseOverlay progress={progressRef} phase={2}>
            <h2 className="font-display text-4xl md:text-6xl text-cream leading-tight mb-4 drop-shadow-lg">
              {t('ancientTitle')}
            </h2>
            <p className="font-body text-base md:text-lg text-cream/70 max-w-md drop-shadow-md">
              {t('ancientSubtitle')}
            </p>
          </PhaseOverlay>

          {/* Phase 3 — Temple parallax layers (cross-fades over the 3D globe) */}
          <TempleParallaxLayers
            progress={progressRef}
            checkAvailabilityLabel={tHero('checkAvailability')}
          />

          {/* Drag / spin interaction hint */}
          <InteractionHint isMobile={isMobile} />
        </div>
      </div>
    </>
  )
}
