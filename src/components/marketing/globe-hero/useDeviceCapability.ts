'use client'

import { useState, useEffect } from 'react'

interface DeviceCapability {
  canRender3D: boolean
  isMobile: boolean
  prefersReducedMotion: boolean
  sphereSegments: number
  textureSize: '1k' | '2k' | '4k'
}

export function useDeviceCapability(): DeviceCapability {
  const [capability, setCapability] = useState<DeviceCapability>({
    canRender3D: true,
    isMobile: false,
    prefersReducedMotion: false,
    sphereSegments: 64,
    textureSize: '2k',
  })

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.innerWidth < 768
    const cores    = navigator.hardwareConcurrency ?? 4
    const isLowEnd = cores <= 2

    const canRender3D = !prefersReducedMotion && !isLowEnd

    // Texture quality: 4k on capable desktop, 2k on mobile/mid-range, 1k on low-end
    let textureSize: '1k' | '2k' | '4k'
    if (!canRender3D || isLowEnd) {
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
      sphereSegments: isLowEnd ? 32 : isMobile ? 48 : 80,
      textureSize,
    })
  }, [])

  return capability
}
