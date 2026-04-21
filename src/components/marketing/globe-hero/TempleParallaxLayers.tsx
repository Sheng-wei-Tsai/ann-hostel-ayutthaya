'use client'

import { useRef, useEffect } from 'react'
import { WatMahathatSilhouette } from '@/components/brand/WatMahathatSilhouette'
import { WatRachaburanaSilhouette } from '@/components/brand/WatRachaburanaSilhouette'
import { AyutthayaSkyline } from '@/components/brand/AyutthayaSkyline'

interface TempleParallaxLayersProps {
  progress: React.RefObject<number>
  checkAvailabilityLabel: string
}

export function TempleParallaxLayers({ progress, checkAvailabilityLabel }: TempleParallaxLayersProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const layer1Ref = useRef<HTMLDivElement>(null)
  const layer2Ref = useRef<HTMLDivElement>(null)
  const layer3Ref = useRef<HTMLDivElement>(null)
  const layer4Ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf: number

    function update() {
      const p = progress.current
      // Temple parallax only active in Phase 3 (progress 0.66–1.0)
      const phase3 = Math.max(0, (p - 0.66) / 0.34)

      if (containerRef.current) {
        containerRef.current.style.opacity = String(phase3)
        containerRef.current.style.pointerEvents = phase3 > 0.1 ? 'auto' : 'none'
      }

      // Each layer moves at different speed for depth illusion
      if (layer1Ref.current) {
        layer1Ref.current.style.transform = `translateY(${(1 - phase3) * 80}px)`
      }
      if (layer2Ref.current) {
        layer2Ref.current.style.transform = `translateY(${(1 - phase3) * 50}px)`
      }
      if (layer3Ref.current) {
        layer3Ref.current.style.transform = `translateY(${(1 - phase3) * 30}px)`
      }
      if (layer4Ref.current) {
        layer4Ref.current.style.transform = `translateY(${(1 - phase3) * 10}px)`
      }

      raf = requestAnimationFrame(update)
    }

    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [progress])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden"
      style={{ opacity: 0, pointerEvents: 'none' }}
    >
      {/* Layer 1: Sky gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-gold/30 to-cream" />

      {/* Layer 2: Distant skyline (slowest parallax) */}
      <div ref={layer1Ref} className="absolute bottom-0 w-full text-brown opacity-[0.12]">
        <AyutthayaSkyline className="w-full h-auto" />
      </div>

      {/* Layer 3: Mid-ground temples */}
      <div ref={layer2Ref} className="absolute bottom-0 w-full flex justify-center gap-24 text-brown opacity-[0.25]">
        <WatMahathatSilhouette className="w-32 md:w-48 h-auto" />
        <WatRachaburanaSilhouette className="w-40 md:w-56 h-auto" />
      </div>

      {/* Layer 4: Foreground architectural details (fastest parallax) */}
      <div ref={layer3Ref} className="absolute bottom-0 w-full text-brown opacity-[0.45]">
        <svg
          viewBox="0 0 800 60"
          className="w-full h-auto"
          fill="currentColor"
          aria-hidden="true"
          preserveAspectRatio="xMidYMax meet"
        >
          {/* Naga balustrade fragments */}
          <path d="M0,60 L0,40 Q20,30 40,40 Q60,50 80,40 Q100,30 120,40 Q140,50 160,40 Q180,30 200,40 Q220,50 240,40 Q260,30 280,40 Q300,50 320,40 Q340,30 360,40 Q380,50 400,40 Q420,30 440,40 Q460,50 480,40 Q500,30 520,40 Q540,50 560,40 Q580,30 600,40 Q620,50 640,40 Q660,30 680,40 Q700,50 720,40 Q740,30 760,40 Q780,50 800,40 L800,60 Z" />
        </svg>
      </div>

      {/* Layer 5: Text overlay */}
      <div ref={layer4Ref} className="absolute inset-0 flex flex-col items-center justify-center z-10 px-8 text-center">
        <h1 className="font-display text-4xl md:text-6xl xl:text-7xl text-cream leading-tight mb-6 max-w-3xl drop-shadow-lg">
          UNIT 2
        </h1>
        <p className="font-body text-base md:text-lg text-cream/80 mb-10 max-w-md drop-shadow-md">
          Sleep, Work & Explore Ayutthaya
        </p>
        <a
          href="#availability"
          className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-body font-medium"
        >
          {checkAvailabilityLabel}
        </a>
      </div>
    </div>
  )
}
