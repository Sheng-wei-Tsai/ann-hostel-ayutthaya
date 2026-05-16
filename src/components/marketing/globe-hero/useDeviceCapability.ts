'use client'

import { useState, useEffect } from 'react'

interface DeviceCapability {
  canRender3D: boolean
  isMobile: boolean
  prefersReducedMotion: boolean
  sphereSegments: number
  textureSize: '1k' | '2k' | '4k'
}

/** Check if the browser supports WebGL2 or WebGL (fallback). */
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    )
  } catch {
    return false
  }
}

export function useDeviceCapability(): DeviceCapability {
  const [capability, setCapability] = useState<DeviceCapability>({
    // Optimistic default: assume capable until proven otherwise.
    // This prevents a flash of fallback content on capable devices.
    canRender3D: true,
    isMobile: false,
    prefersReducedMotion: false,
    sphereSegments: 64,
    textureSize: '2k',
  })

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.innerWidth < 768
    const cores   = navigator.hardwareConcurrency ?? 4

    // Use actual WebGL detection — not CPU core count — as the gate.
    // Virtually every modern device (Mac, PC, phone) supports WebGL.
    const webglOk = detectWebGL()

    // Reduced-motion users: still show the globe (it's visual, not just animation)
    // but reduce segments/quality to limit GPU load when they scroll.
    const canRender3D = webglOk

    // Texture quality: 4k on high-core desktop, 2k on mid-range/mobile, 1k when low
    let textureSize: '1k' | '2k' | '4k'
    if (!canRender3D || prefersReducedMotion) {
      textureSize = '1k'
    } else if (isMobile || cores <= 4) {
      textureSize = '2k'
    } else {
      textureSize = '4k'
    }

    setCapability({
      canRender3D,
      isMobile,
      prefersReducedMotion,
      // Fewer segments when reduced-motion or mobile to save GPU
      sphereSegments: (prefersReducedMotion || isMobile) ? 48 : cores <= 4 ? 64 : 80,
      textureSize,
    })
  }, [])

  return capability
}
