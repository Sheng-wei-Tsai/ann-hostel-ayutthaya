'use client'

import { useState, useEffect } from 'react'

interface DeviceCapability {
  canRender3D: boolean
  isMobile: boolean
  prefersReducedMotion: boolean
  sphereSegments: number
  textureSize: '1k' | '2k' | '4k'
  /** Upper bound for Canvas device-pixel-ratio — capped on mobile to limit fill cost. */
  dprMax: number
  /** MSAA is expensive on mobile GPUs — off there and for reduced-motion. */
  antialias: boolean
  /** Star field density — fewer on mobile to save draw calls. */
  starCount: number
}

interface DeviceSignals {
  innerWidth: number
  cores: number
  prefersReducedMotion: boolean
  webglOk: boolean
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

/**
 * Pure mapping from raw device signals to globe render-quality hints.
 * Extracted so the tuning thresholds are unit-testable without a DOM.
 */
export function deriveCapability({
  innerWidth,
  cores,
  prefersReducedMotion,
  webglOk,
}: DeviceSignals): DeviceCapability {
  const isMobile = innerWidth < 768

  // Virtually every modern device supports WebGL — use detection, not core count, as the gate.
  const canRender3D = webglOk

  // Texture quality: 4k on high-core desktop, 2k on mid-range/mobile, 1k when low.
  let textureSize: '1k' | '2k' | '4k'
  if (!canRender3D || prefersReducedMotion) {
    textureSize = '1k'
  } else if (isMobile || cores <= 4) {
    textureSize = '2k'
  } else {
    textureSize = '4k'
  }

  return {
    canRender3D,
    isMobile,
    prefersReducedMotion,
    // Fewer segments when reduced-motion or mobile to save GPU.
    sphereSegments: (prefersReducedMotion || isMobile) ? 48 : cores <= 4 ? 64 : 80,
    textureSize,
    dprMax: isMobile ? 1.5 : 2,
    antialias: !isMobile && !prefersReducedMotion,
    starCount: isMobile ? 800 : 2000,
  }
}

export function useDeviceCapability(): DeviceCapability {
  const [capability, setCapability] = useState<DeviceCapability>({
    // Optimistic that WebGL works (avoids a flash of fallback), but the cheap
    // render path until the real signals land — safest first frame on low-end phones.
    canRender3D: true,
    isMobile: false,
    prefersReducedMotion: false,
    sphereSegments: 48,
    textureSize: '2k',
    dprMax: 1.5,
    antialias: false,
    starCount: 800,
  })

  useEffect(() => {
    setCapability(
      deriveCapability({
        innerWidth: window.innerWidth,
        cores: navigator.hardwareConcurrency ?? 4,
        prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        webglOk: detectWebGL(),
      }),
    )
  }, [])

  return capability
}
