'use client'

import { useRef, useEffect } from 'react'

export interface DragRotation {
  /** Extra Y rotation from user drag, radians — decays back to 0 on release. */
  yaw: number
  /** Extra X tilt from user drag, radians, clamped. */
  pitch: number
  active: boolean
}

const YAW_PER_PX   = 0.005
const PITCH_PER_PX = 0.003
const PITCH_MAX    = 0.55

/**
 * Lightweight drag-to-spin for the globe. Replaces OrbitControls, which was
 * permanently disabled by the camera animator and therefore never received a
 * drag. Offsets are applied on top of the scroll-driven rotation and spring
 * back to zero after release, so scroll scrubbing stays deterministic.
 *
 * With touch-action: pan-y on the container, vertical touch swipes keep
 * scrolling the page while horizontal drags rotate the globe.
 */
export function useDragRotation(targetRef: React.RefObject<HTMLElement | null>) {
  const drag = useRef<DragRotation>({ yaw: 0, pitch: 0, active: false })

  useEffect(() => {
    const el = targetRef.current
    if (!el) return

    let lastX = 0
    let lastY = 0

    const down = (e: PointerEvent) => {
      drag.current.active = true
      lastX = e.clientX
      lastY = e.clientY
    }
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return
      const d = drag.current
      d.yaw += (e.clientX - lastX) * YAW_PER_PX
      d.pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, d.pitch + (e.clientY - lastY) * PITCH_PER_PX))
      lastX = e.clientX
      lastY = e.clientY
    }
    const up = () => {
      drag.current.active = false
    }

    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [targetRef])

  return drag
}
