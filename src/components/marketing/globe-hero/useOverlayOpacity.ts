'use client'

import { useEffect } from 'react'
import { overlayOpacity } from './cameraPath'

// Controls the opacity of a phase overlay based on scroll progress.
// Mapping lives in cameraPath.overlayOpacity (pure, unit-tested); this hook
// only syncs it to the DOM, skipping writes when the value hasn't changed so
// the loop is free while the scroll position is idle.
export function useOverlayOpacity(
  ref: React.RefObject<HTMLDivElement | null>,
  progress: React.RefObject<number>,
  phase: 1 | 2,
) {
  useEffect(() => {
    let raf: number
    let last = -1

    function update() {
      raf = requestAnimationFrame(update)
      if (!ref.current) return

      const opacity = overlayOpacity(phase, progress.current)
      if (Math.abs(opacity - last) < 0.001) return
      last = opacity
      ref.current.style.opacity = String(opacity)
    }

    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [ref, progress, phase])
}
