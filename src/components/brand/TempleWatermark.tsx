'use client'

import { useEffect, useRef } from 'react'

/**
 * Ayutthaya prang silhouette — three towers (Wat Phra Si Sanphet style).
 * Positioned at bottom-right of hero section. Slow parallax on scroll.
 * Disabled on prefers-reduced-motion.
 * DESIGN.md §Thai Cultural Motifs — Temple Watermark
 */
export function TempleWatermark() {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mediaQuery.matches) return

    function onScroll() {
      if (!ref.current) return
      const scrollY = window.scrollY
      const viewH = window.innerHeight
      const progress = Math.min(scrollY / viewH, 1)
      ref.current.style.transform = `translateY(${progress * -20}px)`
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 200"
      aria-hidden="true"
      className="temple-watermark pointer-events-none absolute bottom-0 right-0 w-48 md:w-72 opacity-[0.04] text-brown"
      fill="currentColor"
    >
      {/* Three Ayutthaya prangs — central taller, flanked by two shorter */}
      {/* Left prang */}
      <rect x="40" y="120" width="40" height="80" />
      <polygon points="40,120 60,60 80,120" />
      <rect x="48" y="100" width="8" height="20" />
      <rect x="64" y="100" width="8" height="20" />
      {/* Central prang (tallest) */}
      <rect x="130" y="100" width="60" height="100" />
      <polygon points="130,100 160,20 190,100" />
      <rect x="140" y="80" width="10" height="20" />
      <rect x="165" y="80" width="10" height="20" />
      <rect x="155" y="60" width="10" height="20" />
      {/* Right prang */}
      <rect x="240" y="120" width="40" height="80" />
      <polygon points="240,120 260,60 280,120" />
      <rect x="248" y="100" width="8" height="20" />
      <rect x="264" y="100" width="8" height="20" />
      {/* Ground platform */}
      <rect x="20" y="195" width="280" height="5" />
      <rect x="60" y="185" width="200" height="10" />
      <rect x="100" y="175" width="120" height="10" />
    </svg>
  )
}
