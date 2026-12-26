'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ThailandMarker } from './ThailandMarker'
import { AtmosphereGlow } from './AtmosphereGlow'
import { globeYRotation } from './cameraPath'
import { smoothingAlpha } from './smoothing'
import type { DragRotation } from './useDragRotation'

const GLOBE_RADIUS = 1

interface EarthGlobeProps {
  progress: React.RefObject<number>
  drag: React.RefObject<DragRotation>
  textureSize: '1k' | '2k' | '4k'
  sphereSegments: number
}

export function EarthGlobe({
  progress,
  drag,
  textureSize,
  sphereSegments,
}: EarthGlobeProps) {
  const groupRef = useRef<THREE.Group>(null)
  // Smoothed approach toward the pure scroll-driven rotation target. The old
  // integrated auto-spin made rotation depend on scroll *history* — scrubbing
  // back up never reversed it, which read as the globe "sticking".
  const rotY = useRef(0)

  const texturePath =
    textureSize === '4k' ? '/assets/3d/earth-4k.webp' :
    textureSize === '2k' ? '/assets/3d/earth-2k.webp' :
                           '/assets/3d/earth-1k.webp'

  // Load main texture + specular map together
  const [earthMap, specularMap] = useTexture([
    texturePath,
    '/assets/3d/earth-specular.webp',
  ])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    const d = Math.min(delta, 1 / 30)  // clamp after a backgrounded tab to avoid a jump
    const k = smoothingAlpha(0.22, d)

    rotY.current += (globeYRotation(progress.current) - rotY.current) * k

    // User drag offsets ride on top and spring back to zero after release.
    const dr = drag.current
    if (!dr.active) {
      const decay = 1 - smoothingAlpha(0.06, d)
      dr.yaw *= decay
      dr.pitch *= decay
    }

    groupRef.current.rotation.y = rotY.current + dr.yaw
    groupRef.current.rotation.x = dr.pitch
  })

  return (
    <group ref={groupRef}>
      {/* Earth sphere */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, sphereSegments, sphereSegments]} />
        <meshStandardMaterial
          map={earthMap}
          metalnessMap={specularMap}
          roughness={0.85}
          metalness={0.15}
        />
      </mesh>

      {/* Atmospheric glow */}
      <AtmosphereGlow radius={1.028} />

      {/* Ayutthaya pin (rotates with globe) */}
      <ThailandMarker progress={progress} globeRadius={GLOBE_RADIUS} />
    </group>
  )
}
