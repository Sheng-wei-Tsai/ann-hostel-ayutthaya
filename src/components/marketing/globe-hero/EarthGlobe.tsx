'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { ThailandMarker } from './ThailandMarker'
import { AtmosphereGlow } from './AtmosphereGlow'
import { smoothingAlpha } from './smoothing'

// ── Globe rotation constants ──────────────────────────────────────────────────
// Three.js SphereGeometry UV mapping: phi=π/2 → +Z (90°W = Americas faces camera at rotation=0)
// Ayutthaya at 100.58°E. Solving for θ so Thailand faces +Z: θ = 2.957 rad (169.42° westward)
const THAILAND_Y_ROT = 2.957
const INITIAL_Y_ROT  = 0        // Americas/Atlantic at start

const GLOBE_RADIUS = 1

interface EarthGlobeProps {
  progress: React.RefObject<number>
  isUserInteracting: React.RefObject<boolean>
  textureSize: '1k' | '2k' | '4k'
  sphereSegments: number
}

export function EarthGlobe({
  progress,
  isUserInteracting,
  textureSize,
  sphereSegments,
}: EarthGlobeProps) {
  const groupRef = useRef<THREE.Group>(null)

  const texturePath =
    textureSize === '4k' ? '/assets/3d/earth-4k.jpg' :
    textureSize === '2k' ? '/assets/3d/earth-2k.jpg' :
                           '/assets/3d/earth-1k.jpg'

  // Load main texture + specular map together
  const [earthMap, specularMap] = useTexture([
    texturePath,
    '/assets/3d/earth-specular.jpg',
  ])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    // While the user drags, OrbitControls owns the camera — freeze self-rotation
    // so the globe doesn't compound-spin against the drag (the "not smooth" jank).
    if (isUserInteracting.current) return

    const p = progress.current
    const d = Math.min(delta, 1 / 30)  // clamp after a backgrounded tab to avoid a jump

    if (p < 0.33) {
      // Phase 1: gentle auto-spin then start approaching Thailand
      const phaseT    = p / 0.33
      const autoSpin  = 0.10 * d * (1 - phaseT)  // slow auto-rotate (delta-scaled)
      groupRef.current.rotation.y += autoSpin
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        THAILAND_Y_ROT,
        smoothingAlpha(phaseT * 0.035, d),
      )
    } else {
      // Phase 2+: snap to Thailand with damped approach
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        THAILAND_Y_ROT,
        smoothingAlpha(0.055, d),
      )
    }
  })

  return (
    <group ref={groupRef} rotation={[0, INITIAL_Y_ROT, 0]}>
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
