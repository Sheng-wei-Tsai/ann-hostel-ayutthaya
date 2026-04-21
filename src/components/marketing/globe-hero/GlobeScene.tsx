'use client'

import { Suspense, useRef } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { Stars, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { EarthGlobe } from './EarthGlobe'

// World position of Ayutthaya surface point AFTER globe rotation to THAILAND_Y_ROT=2.957
// Derived from lat/lon (14.35°N, 100.58°E) through Three.js sphere coords + Y-rotation.
const AYUTTHAYA_WORLD = new THREE.Vector3(0.015, 0.248, 0.97)

// Smooth-step interpolation for cinematic movement
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

interface CameraAnimatorProps {
  progress: React.RefObject<number>
  isUserInteracting: React.RefObject<boolean>
}

function CameraAnimator({ progress, isUserInteracting }: CameraAnimatorProps) {
  const { camera, controls } = useThree()

  const camTarget = useRef(new THREE.Vector3(0, 0, 0))
  const camPos    = useRef(new THREE.Vector3(0, 0.5, 5))

  useFrame(() => {
    // User is dragging: let OrbitControls handle everything
    if (isUserInteracting.current) return

    const p = progress.current

    // ── Phase 1 (0→0.33): full-earth view, globe auto-spins to Thailand ──
    if (p < 0.33) {
      const t = smoothstep(p / 0.33)
      camPos.current.set(0, THREE.MathUtils.lerp(0.5, 0.35, t), THREE.MathUtils.lerp(5.0, 3.2, t))
      camTarget.current.set(0, 0, 0)
    }
    // ── Phase 2 (0.33→0.66): zoom in toward Southeast Asia ──
    else if (p < 0.66) {
      const t = smoothstep((p - 0.33) / 0.33)
      camPos.current.set(
        THREE.MathUtils.lerp(0, AYUTTHAYA_WORLD.x * 0.2, t),
        THREE.MathUtils.lerp(0.35, 0.32, t),
        THREE.MathUtils.lerp(3.2, 1.85, t),
      )
      camTarget.current.set(
        THREE.MathUtils.lerp(0, AYUTTHAYA_WORLD.x * 0.6, t),
        THREE.MathUtils.lerp(0, AYUTTHAYA_WORLD.y * 0.6, t),
        THREE.MathUtils.lerp(0, AYUTTHAYA_WORLD.z * 0.6, t),
      )
    }
    // ── Phase 3 (0.66→1.0): close dive into Ayutthaya (Google Earth landing) ──
    else {
      const t = smoothstep((p - 0.66) / 0.34)
      camPos.current.set(
        THREE.MathUtils.lerp(AYUTTHAYA_WORLD.x * 0.2, AYUTTHAYA_WORLD.x * 0.3, t),
        THREE.MathUtils.lerp(0.32, AYUTTHAYA_WORLD.y + 0.10, t),
        THREE.MathUtils.lerp(1.85, 1.28, t),
      )
      camTarget.current.set(
        THREE.MathUtils.lerp(AYUTTHAYA_WORLD.x * 0.6, AYUTTHAYA_WORLD.x, t),
        THREE.MathUtils.lerp(AYUTTHAYA_WORLD.y * 0.6, AYUTTHAYA_WORLD.y * 0.9, t),
        THREE.MathUtils.lerp(AYUTTHAYA_WORLD.z * 0.6, AYUTTHAYA_WORLD.z * 0.95, t),
      )
    }

    // Smooth lerp camera position and orbit target
    const lerpK = 0.04
    camera.position.lerp(camPos.current, lerpK)

    const orb = controls as THREE.EventDispatcher & { target: THREE.Vector3; update(): void }
    if (orb?.target) {
      orb.target.lerp(camTarget.current, lerpK)
      orb.update()
    }
  })

  return null
}

interface GlobeSceneProps {
  progress: React.RefObject<number>
  isUserInteracting: React.RefObject<boolean>
  textureSize: '1k' | '2k' | '4k'
  sphereSegments: number
}

export function GlobeScene({
  progress,
  isUserInteracting,
  textureSize,
  sphereSegments,
}: GlobeSceneProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.5, 5], fov: 42 }}
      style={{ background: 'transparent' }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      {/* Lighting — sun from upper-right, soft fill from opposite */}
      <ambientLight intensity={0.22} />
      <directionalLight position={[6, 4, 4]} intensity={1.6} color="#fff8f0" />
      <directionalLight position={[-4, -2, -4]} intensity={0.18} color="#a0c8ff" />
      <pointLight position={[0, 8, 0]} intensity={0.4} color="#fff0d0" />

      {/* Star field */}
      <Stars radius={90} depth={70} count={2000} factor={4} saturation={0} fade speed={0.3} />

      {/* Drag / pinch / scroll controls — always enabled */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.55}
        zoomSpeed={0.9}
        minDistance={1.18}
        maxDistance={9}
        enablePan={false}
        touches={{
          ONE: 1,  // TOUCH.ROTATE
          TWO: 2,  // TOUCH.DOLLY_ROTATE
        }}
        onStart={() => { isUserInteracting.current = true }}
        onEnd={() => {
          // Small delay so the lerp doesn't snap back immediately
          setTimeout(() => { isUserInteracting.current = false }, 2000)
        }}
      />

      {/* Programmatic camera animation (pauses when user drags) */}
      <CameraAnimator progress={progress} isUserInteracting={isUserInteracting} />

      {/* Earth + atmosphere + marker */}
      <Suspense fallback={null}>
        <EarthGlobe
          progress={progress}
          isUserInteracting={isUserInteracting}
          textureSize={textureSize}
          sphereSegments={sphereSegments}
        />
      </Suspense>
    </Canvas>
  )
}
