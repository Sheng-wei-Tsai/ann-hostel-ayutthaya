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
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none globe-hint-fade">
      <div className="flex items-center gap-3 backdrop-blur-sm px-4 py-2 border-t border-b border-cream/20">
        <Icon size={11} strokeWidth={1.25} className="text-cream/60" />
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/60">
          {isMobile ? 'drag · pinch' : 'drag · scroll'}
        </span>
      </div>
    </div>
  )
}

export default function GlobeHero() {
  const containerRef      = useRef<HTMLDivElement>(null)
  const progressRef       = useScrollProgress(containerRef)
  const isUserInteracting = useRef(false)
  const [contextLost, setContextLost] = useState(false)
  const { canRender3D, textureSize, sphereSegments, isMobile, dprMax, antialias, starCount } =
    useDeviceCapability()

  const t     = useTranslations('home.globeHero')
  const tHero = useTranslations('home.hero')

  // No WebGL, or the GPU dropped the context mid-session → static hero, no crash.
  if (!canRender3D || contextLost) {
    return <GlobeHeroFallback />
  }

  return (
    <div ref={containerRef} className="relative -mt-16 lg:-mt-20" style={{ height: '300vh' }}>
      {/* Sticky viewport pinned for the full 300vh scroll */}
      <div className="sticky top-0 min-h-[100dvh] w-full overflow-hidden bg-charcoal">

        {/* Globe canvas
            touch-action:pan-y lets vertical finger-swipe reach GSAP ScrollTrigger
            while horizontal drag goes to OrbitControls rotation. */}
        <div className="absolute inset-0" style={{ touchAction: 'pan-y' }} role="img" aria-label="Interactive 3D globe showing Thailand and Ayutthaya's location in Southeast Asia">
          <GlobeScene
            progress={progressRef}
            isUserInteracting={isUserInteracting}
            textureSize={textureSize}
            sphereSegments={sphereSegments}
            dprMax={dprMax}
            antialias={antialias}
            starCount={starCount}
            onContextLost={() => setContextLost(true)}
          />
        </div>

        {/* Phase 1 — Discover Ayutthaya */}
        <PhaseOverlay progress={progressRef} phase={1}>
          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cream/45 mb-6">
            i · approach
          </p>
          <h2 className="font-display text-5xl md:text-7xl lowercase text-cream leading-[0.95] tracking-tight mb-6 max-w-3xl">
            {t('discoverTitle').toLowerCase()}
          </h2>
          <div className="h-px w-12 bg-cream/30 mb-6" aria-hidden />
          <p className="font-body text-sm md:text-base text-cream/55 max-w-sm leading-relaxed">
            {t('discoverSubtitle')}
          </p>
        </PhaseOverlay>

        {/* Phase 2 — Ancient Capital */}
        <PhaseOverlay progress={progressRef} phase={2}>
          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cream/45 mb-6">
            ii · descent
          </p>
          <h2 className="font-display text-5xl md:text-7xl lowercase text-cream leading-[0.95] tracking-tight mb-6 max-w-3xl">
            {t('ancientTitle').toLowerCase()}
          </h2>
          <div className="h-px w-12 bg-cream/30 mb-6" aria-hidden />
          <p className="font-body text-sm md:text-base text-cream/55 max-w-sm leading-relaxed">
            {t('ancientSubtitle')}
          </p>
        </PhaseOverlay>

        {/* Phase 3 — Temple parallax + building landing */}
        <TempleParallaxLayers
          progress={progressRef}
          checkAvailabilityLabel={tHero('checkAvailability')}
        />

        {/* Interaction hint */}
        <InteractionHint isMobile={isMobile} />
      </div>
    </div>
  )
}
