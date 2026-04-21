'use client'

import { useEffect } from 'react'

// Controls the opacity of a phase overlay based on scroll progress.
// Phase 1: visible at progress 0.05–0.30
// Phase 2: visible at progress 0.35–0.60
export function useOverlayOpacity(
  ref: React.RefObject<HTMLDivElement | null>,
  progress: React.RefObject<number>,
  phase: 1 | 2,
) {
  useEffect(() => {
    let raf: number

    function update() {
      if (!ref.current) {
        raf = requestAnimationFrame(update)
        return
      }

      const p = progress.current
      let opacity: number

      if (phase === 1) {
        // Fade in 0.05–0.12, hold 0.12–0.25, fade out 0.25–0.33
        if (p < 0.05) opacity = 0
        else if (p < 0.12) opacity = (p - 0.05) / 0.07
        else if (p < 0.25) opacity = 1
        else if (p < 0.33) opacity = 1 - (p - 0.25) / 0.08
        else opacity = 0
      } else {
        // Fade in 0.35–0.42, hold 0.42–0.55, fade out 0.55–0.63
        if (p < 0.35) opacity = 0
        else if (p < 0.42) opacity = (p - 0.35) / 0.07
        else if (p < 0.55) opacity = 1
        else if (p < 0.63) opacity = 1 - (p - 0.55) / 0.08
        else opacity = 0
      }

      ref.current.style.opacity = String(opacity)
      raf = requestAnimationFrame(update)
    }

    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [ref, progress, phase])
}
