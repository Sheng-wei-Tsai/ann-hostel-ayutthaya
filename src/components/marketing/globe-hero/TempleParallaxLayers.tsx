'use client'

import { hostel } from '@/lib/hostel'
import { useRef, useEffect } from 'react'
import Image from 'next/image'
import { phase3Progress } from './cameraPath'
import { WatMahathatSilhouette } from '@/components/brand/WatMahathatSilhouette'
import { WatRachaburanaSilhouette } from '@/components/brand/WatRachaburanaSilhouette'
import { AyutthayaSkyline } from '@/components/brand/AyutthayaSkyline'
import { Logo } from '@/components/brand/Logo'

interface TempleParallaxLayersProps {
  progress: React.RefObject<number>
  checkAvailabilityLabel: string
}

export function TempleParallaxLayers({ progress, checkAvailabilityLabel }: TempleParallaxLayersProps) {
  const containerRef  = useRef<HTMLDivElement>(null)
  const layer1Ref     = useRef<HTMLDivElement>(null) // distant skyline
  const layer2Ref     = useRef<HTMLDivElement>(null) // mid temples
  const layer3Ref     = useRef<HTMLDivElement>(null) // naga balustrade
  const photoRef      = useRef<HTMLDivElement>(null) // hostel exterior photo
  const pinRef        = useRef<HTMLDivElement>(null) // location pin badge
  const textRef       = useRef<HTMLDivElement>(null) // CTA text

  useEffect(() => {
    let raf: number
    let last = -1

    function update() {
      raf = requestAnimationFrame(update)

      const phase3 = phase3Progress(progress.current)
      // Skip the style writes while scroll is idle — three always-on rAF DOM
      // writers competed with the WebGL loop for main-thread time.
      if (Math.abs(phase3 - last) < 0.001) return
      last = phase3

      if (containerRef.current) {
        containerRef.current.style.opacity = String(phase3)
        containerRef.current.style.pointerEvents = phase3 > 0.1 ? 'auto' : 'none'
      }

      // Parallax layers rise at different speeds
      if (layer1Ref.current)
        layer1Ref.current.style.transform = `translateY(${(1 - phase3) * 100}px)`
      if (layer2Ref.current)
        layer2Ref.current.style.transform = `translateY(${(1 - phase3) * 65}px)`
      if (layer3Ref.current)
        layer3Ref.current.style.transform = `translateY(${(1 - phase3) * 38}px)`

      // Hostel photo cross-fades in during second half of phase 3
      const photoOpacity = Math.max(0, (phase3 - 0.35) / 0.65)
      if (photoRef.current)
        photoRef.current.style.opacity = String(photoOpacity)

      // Pin badge fades in slightly after photo
      const pinOpacity = Math.max(0, (phase3 - 0.5) / 0.5)
      if (pinRef.current)
        pinRef.current.style.opacity = String(pinOpacity)

      // CTA text slides up at end of phase 3
      const textOpacity = Math.max(0, (phase3 - 0.65) / 0.35)
      if (textRef.current) {
        textRef.current.style.opacity = String(textOpacity)
        textRef.current.style.transform = `translateY(${(1 - textOpacity) * 24}px)`
      }
    }

    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [progress])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden"
      style={{ opacity: 0, pointerEvents: 'none' }}
    >
      {/* Sky gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-charcoal via-[#3a2a1e] to-[#c89b4a]/40" />

      {/* Layer 1: Distant Ayutthaya skyline */}
      <div ref={layer1Ref} className="absolute bottom-0 w-full text-brown opacity-10">
        <AyutthayaSkyline className="w-full h-auto" />
      </div>

      {/* Layer 2: Mid-ground temple silhouettes */}
      <div ref={layer2Ref} className="absolute bottom-0 w-full flex justify-center gap-24 text-brown opacity-20">
        <WatMahathatSilhouette className="w-32 md:w-48 h-auto" />
        <WatRachaburanaSilhouette className="w-40 md:w-56 h-auto" />
      </div>

      {/* Layer 3: Foreground naga balustrade */}
      <div ref={layer3Ref} className="absolute bottom-0 w-full text-brown opacity-50">
        <svg viewBox="0 0 800 60" className="w-full h-auto" fill="currentColor" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
          <path d="M0,60 L0,40 Q20,30 40,40 Q60,50 80,40 Q100,30 120,40 Q140,50 160,40 Q180,30 200,40 Q220,50 240,40 Q260,30 280,40 Q300,50 320,40 Q340,30 360,40 Q380,50 400,40 Q420,30 440,40 Q460,50 480,40 Q500,30 520,40 Q540,50 560,40 Q580,30 600,40 Q620,50 640,40 Q660,30 680,40 Q700,50 720,40 Q740,30 760,40 Q780,50 800,40 L800,60 Z" />
        </svg>
      </div>

      {/* Hostel exterior photo — "landing destination" */}
      <div ref={photoRef} className="absolute inset-0" style={{ opacity: 0 }}>
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
        <div className="absolute top-0 inset-x-0 z-10 h-32 bg-gradient-to-b from-charcoal/60 to-transparent" />
        <Image
          src="/photos/outlook/exterior-1.webp"
          alt="UNIT 2 Hostel exterior — Ayutthaya"
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Location pin — separate ref, no duplicate */}
      <div
        ref={pinRef}
        className="absolute top-[38%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1"
        style={{ opacity: 0 }}
      >
        <div className="flex items-center gap-3 backdrop-blur-sm px-4 py-2 border-t border-b border-gold/40">
          <svg width="9" height="12" viewBox="0 0 11 14" fill="none" aria-hidden="true" className="shrink-0">
            <path d="M5.5 0C2.462 0 0 2.462 0 5.5 0 9.625 5.5 14 5.5 14S11 9.625 11 5.5C11 2.462 8.538 0 5.5 0z" fill="#C89B4A"/>
            <circle cx="5.5" cy="5.5" r="2.2" fill="#FAF4E7"/>
          </svg>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cream/85 whitespace-nowrap">
            {hostel.street}
          </span>
        </div>
        <div className="w-px h-6 bg-gold/40" />
        <div className="w-1.5 h-1.5 rounded-full bg-gold/85" style={{ boxShadow: '0 0 10px rgba(200,155,74,0.6)' }} />
      </div>

      {/* CTA overlay */}
      <div
        ref={textRef}
        className="absolute bottom-0 inset-x-0 z-20 flex flex-col items-center pb-16 md:pb-24 px-8 text-center"
        style={{ opacity: 0 }}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-cream/45 mb-5">
          <span lang="th">๓</span> · arrival
        </p>
        <Logo className="w-44 md:w-60 xl:w-72 mb-6" variant="light" />
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-gold/75 mb-10">
          <span className="h-px w-6 bg-gold/40" aria-hidden />
          <span>ayutthaya · 350 THB · night</span>
          <span className="h-px w-6 bg-gold/40" aria-hidden />
        </div>
        <a
          href="#availability"
          className="group inline-flex items-center gap-4 bg-cream text-charcoal px-8 py-4 hover:bg-gold/90 transition-colors duration-200"
        >
          <span className="font-display text-base lowercase tracking-tight">
            {checkAvailabilityLabel.toLowerCase()}
          </span>
          <span aria-hidden className="font-mono text-base transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </a>
      </div>
    </div>
  )
}
