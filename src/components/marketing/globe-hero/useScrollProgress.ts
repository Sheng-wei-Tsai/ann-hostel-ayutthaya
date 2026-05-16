'use client'

import { useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useScrollProgress(containerRef: React.RefObject<HTMLDivElement | null>) {
  const progressRef = useRef(0)

  useEffect(() => {
    if (!containerRef.current) return

    const trigger = ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top top',
      end: 'bottom bottom',
      // scrub: 0.15 — tight enough for snappy response, still smoothed by
      // the camera lerpK=0.18 in GlobeScene. Old value (0.5) was the main
      // reason the camera appeared frozen — progress lagged too far behind scroll.
      scrub: 0.15,
      onUpdate: (self) => {
        progressRef.current = self.progress
      },
    })

    return () => trigger.kill()
  }, [containerRef])

  return progressRef
}
