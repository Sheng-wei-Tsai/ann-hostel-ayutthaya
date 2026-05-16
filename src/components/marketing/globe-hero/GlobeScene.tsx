'use client'

import { Suspense, useRef } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { Stars, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { EarthGlobe } from './EarthGlobe'

// Ayutthaya surface normal in world space (after globe rotation THAILAND_Y_ROT=2.957)
// Camera flies in ALONG this vector — gives the true "Google Earth dive" path.
const AYU = new THREE.Vector3(0.015, 0.248, 0.97).normalize()

// Camera waypoints — expressed as distance from globe center
// along the Ayutthaya approach vector + a slight altitude offset
function cameraFromDist(dist: number, altY = 0): THREE.Vector3 {
  return AYU.clone().multiplyScalar(dist).add(new THREE.Vector3(0, altY, 0))
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return c * c * (3 - 2 * c)
}

interface CameraAnimatorProps {
  progress: React.RefObject<number>
  isUserInteracting: React.RefObject<boolean>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  controlsRef: React.RefObject<any>
}

function CameraAnimator({ progress, isUserInteracting, controlsRef }: CameraAnimatorProps) {
  const { camera } = useThree()
  const cam = camera as THREE.PerspectiveCamera

  // Current animated look-at point
  const lookAtNow = useRef(new THREE.Vector3(0, 0, 0))

  // Run at priority 1 — AFTER OrbitControls (priority 0) so we always win
  useFrame(() => {
    const ctrl = controlsRef.current

    if (isUserInteracting.current) {
      // User dragging: re-enable OrbitControls, hand control over
      if (ctrl) ctrl.enabled = true
      return
    }

    // Scroll animation owns the camera — disable OrbitControls so it doesn't fight us
    if (ctrl) ctrl.enabled = false

    const p = progress.current

    let wantPos: THREE.Vector3
    let wantLook: THREE.Vector3
    let wantFov: number

    if (p < 0.33) {
      // ── Phase 1: full earth, globe auto-spins toward Thailand ─────────────
      const t = smoothstep(p / 0.33)
      wantPos  = cameraFromDist(THREE.MathUtils.lerp(5.5, 3.4, t), THREE.MathUtils.lerp(0.5, 0.2, t))
      wantLook = new THREE.Vector3(0, THREE.MathUtils.lerp(0, 0.05, t), 0)
      wantFov  = THREE.MathUtils.lerp(42, 38, t)
    } else if (p < 0.66) {
      // ── Phase 2: zoom in — SE Asia fills the screen ───────────────────────
      const t = smoothstep((p - 0.33) / 0.33)
      // Approach along the surface normal: 3.4 → 1.7 units from centre
      wantPos  = cameraFromDist(THREE.MathUtils.lerp(3.4, 1.7, t), THREE.MathUtils.lerp(0.2, 0.04, t))
      // Look-at shifts from globe centre toward Ayutthaya surface
      wantLook = new THREE.Vector3(
        THREE.MathUtils.lerp(0, AYU.x * 0.75, t),
        THREE.MathUtils.lerp(0.05, AYU.y * 0.75, t),
        THREE.MathUtils.lerp(0, AYU.z * 0.75, t),
      )
      wantFov  = THREE.MathUtils.lerp(38, 28, t)
    } else {
      // ── Phase 3: final dive — fly into Ayutthaya like Google Earth ────────
      const t = smoothstep((p - 0.66) / 0.34)
      // 1.7 → 1.08 (0.08 units above surface = like a low helicopter)
      wantPos  = cameraFromDist(THREE.MathUtils.lerp(1.7, 1.08, t), THREE.MathUtils.lerp(0.04, 0.01, t))
      wantLook = new THREE.Vector3(
        THREE.MathUtils.lerp(AYU.x * 0.75, AYU.x * 0.98, t),
        THREE.MathUtils.lerp(AYU.y * 0.75, AYU.y * 0.98, t),
        THREE.MathUtils.lerp(AYU.z * 0.75, AYU.z * 0.98, t),
      )
      wantFov  = THREE.MathUtils.lerp(28, 18, t)
    }

    // ── Responsive lerp — 0.18 = smooth but snappy (not laggy 0.04) ─────────
    const k = 0.18
    camera.position.lerp(wantPos, k)
    lookAtNow.current.lerp(wantLook, k)
    camera.lookAt(lookAtNow.current)

    // Narrowing FOV simulates a zoom lens closing in (Google Earth aesthetic)
    if (cam.fov !== undefined) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, wantFov, k)
      cam.updateProjectionMatrix()
    }
  }) // priority 0 (default) → runs after OrbitControls (-1), keeps auto-render enabled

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null)

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.5, 5.5], fov: 42, near: 0.01, far: 500 }}
      style={{ background: 'transparent' }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      {/* Lighting */}
      <ambientLight intensity={0.22} />
      <directionalLight position={[6, 4, 4]} intensity={1.6} color="#fff8f0" />
      <directionalLight position={[-4, -2, -4]} intensity={0.18} color="#a0c8ff" />
      <pointLight position={[0, 8, 0]} intensity={0.4} color="#fff0d0" />

      {/* Stars */}
      <Stars radius={90} depth={70} count={2000} factor={4} saturation={0} fade speed={0.3} />

      {/*
        OrbitControls:
        - enableZoom={false} → wheel events bubble up to the page so GSAP ScrollTrigger
          can capture them for scroll progress (this is the #1 bug fix)
        - starts disabled; CameraAnimator enables it only when user drags
        - touch ONE = rotate, touch TWO = rotate+dolly (mobile pinch)
      */}
      {/*
        enableZoom={false} → wheel events bubble to the page for GSAP ScrollTrigger.
        No `enabled` prop — CameraAnimator sets ctrl.enabled imperatively each frame
        so React's render cycle never fights the animation.
      */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.55}
        touches={{ ONE: 1, TWO: 2 }}
        onStart={() => { isUserInteracting.current = true }}
        onEnd={() => {
          setTimeout(() => { isUserInteracting.current = false }, 1500)
        }}
      />

      {/* Camera animator — drives position from scroll progress */}
      <CameraAnimator
        progress={progress}
        isUserInteracting={isUserInteracting}
        controlsRef={controlsRef}
      />

      {/* Earth + atmosphere + Ayutthaya marker */}
      <Suspense fallback={null}>
        <EarthGlobe
          progress={progress}
          textureSize={textureSize}
          sphereSegments={sphereSegments}
        />
      </Suspense>
    </Canvas>
  )
}
