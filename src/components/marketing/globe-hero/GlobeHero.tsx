'use client'

import { useRef, useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { GlobeScene } from './GlobeScene'
import { TempleParallaxLayers } from './TempleParallaxLayers'
import { useScrollProgress } from './useScrollProgress'
import { useDeviceCapability } from './useDeviceCapability'
import { useDragRotation } from './useDragRotation'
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

// Thai-numeral journey rail — ๑ ๒ ๓ on the right edge marking the three acts
// (approach · descent · arrival), the active one lit gold like a temple lamp.
function PhaseRail({ progress }: { progress: React.RefObject<number> }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf: number
    let last = -1

    function update() {
      raf = requestAnimationFrame(update)
      if (!ref.current) return
      const p = progress.current
      const phase = p < 0.33 ? 1 : p < 0.66 ? 2 : 3
      if (phase === last) return
      last = phase
      ref.current.querySelectorAll<HTMLElement>('[data-i]').forEach((el) => {
        el.dataset.active = String(Number(el.dataset.i) === phase)
      })
    }

    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [progress])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-2.5 pointer-events-none select-none"
    >
      {(['๑', '๒', '๓'] as const).map((numeral, i) => (
        <div key={numeral} className="flex flex-col items-center gap-2.5">
          {i > 0 && <span className="w-px h-7 bg-cream/15" />}
          <span
            lang="th"
            data-i={i + 1}
            data-active="false"
            className="font-body text-[11px] leading-none text-cream/30 transition-all duration-slow data-[active=true]:text-gold data-[active=true]:scale-125"
          >
            {numeral}
          </span>
        </div>
      ))}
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
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasBoxRef = useRef<HTMLDivElement>(null)
  const progressRef  = useScrollProgress(containerRef)
  const dragRef      = useDragRotation(canvasBoxRef)
  const [contextLost, setContextLost] = useState(false)
  const [inView, setInView] = useState(true)
  const { canRender3D, prefersReducedMotion, textureSize, sphereSegments, isMobile, dprMax, antialias, starCount } =
    useDeviceCapability()

  const t     = useTranslations('home.globeHero')
  const tHero = useTranslations('home.hero')

  // Render only while on screen — the canvas stays mounted for the whole page
  // and an always-on WebGL loop janked scrolling through the sections below.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { rootMargin: '100px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // No WebGL, GPU dropped the context, or reduced motion (a 300vh camera dive
  // is exactly what that preference opts out of) → the static hero already
  // rendered by GlobeHeroWrapper stands alone. Returning a second fallback
  // here duplicated the hero section.
  if (!canRender3D || contextLost || prefersReducedMotion) {
    return null
  }

  return (
    <div ref={containerRef} className="relative -mt-16 lg:-mt-20" style={{ height: '300vh' }}>
      {/* Sticky viewport pinned for the full 300vh scroll */}
      <div className="sticky top-0 min-h-[100dvh] w-full overflow-hidden bg-charcoal">

        {/* Globe canvas
            touch-action:pan-y lets vertical finger-swipe reach GSAP ScrollTrigger
            while horizontal drag rotates the globe (useDragRotation). */}
        <div
          ref={canvasBoxRef}
          className="globe-hero-canvas absolute inset-0 cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'pan-y' }}
          role="img"
          aria-label="Interactive 3D globe showing Thailand and Ayutthaya's location in Southeast Asia"
        >
          <GlobeScene
            progress={progressRef}
            drag={dragRef}
            inView={inView}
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
            <span lang="th">๑</span> · approach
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
            <span lang="th">๒</span> · descent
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

        {/* Thai-numeral journey rail */}
        <PhaseRail progress={progressRef} />

        {/* Interaction hint */}
        <InteractionHint isMobile={isMobile} />
      </div>
    </div>
  )
}
