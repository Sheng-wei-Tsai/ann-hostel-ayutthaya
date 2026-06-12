'use client'

import { Suspense, useEffect } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import { EarthGlobe } from './EarthGlobe'
import { cameraPose } from './cameraPath'
import { smoothingAlpha } from './smoothing'
import type { DragRotation } from './useDragRotation'

// Ayutthaya surface normal in world space (after globe rotation THAILAND_Y_ROT=2.957)
// Camera flies in ALONG this vector — gives the true "Google Earth dive" path.
const AYU = new THREE.Vector3(0.015, 0.248, 0.97).normalize()

// Scratch vectors — reused every frame. Per-frame `new Vector3()`/`clone()`
// allocations were a GC-pause source that read as scroll stutter.
const scratchPos  = new THREE.Vector3()
const scratchLook = new THREE.Vector3()
const lookAtNow   = new THREE.Vector3()

interface CameraAnimatorProps {
  progress: React.RefObject<number>
}

function CameraAnimator({ progress }: CameraAnimatorProps) {
  const { camera } = useThree()
  const cam = camera as THREE.PerspectiveCamera

  useFrame((_, delta) => {
    // Pure pose from scroll progress (deterministic, reversible), then ONE
    // smoothing layer toward it. ScrollTrigger scrub is direct — stacking a
    // scrub lag on top of this lerp was the old double-smoothing mush.
    const pose = cameraPose(progress.current)

    scratchPos.copy(AYU).multiplyScalar(pose.dist)
    scratchPos.y += pose.altY
    scratchLook.copy(AYU).multiplyScalar(pose.lookBlend)

    const k = smoothingAlpha(0.22, Math.min(delta, 1 / 30))
    camera.position.lerp(scratchPos, k)
    lookAtNow.lerp(scratchLook, k)
    camera.lookAt(lookAtNow)

    // Narrowing FOV simulates a zoom lens closing in (Google Earth aesthetic)
    cam.fov += (pose.fov - cam.fov) * k
    cam.updateProjectionMatrix()
  })

  return null
}

// Swaps to the static fallback if the GPU drops the WebGL context (low-end mobile
// memory pressure) instead of leaving a frozen black canvas.
function ContextLossGuard({ onLost }: { onLost: () => void }) {
  const { gl } = useThree()
  useEffect(() => {
    const canvas = gl.domElement
    const handle = (e: Event) => {
      e.preventDefault()  // lets the browser attempt restore; we degrade gracefully
      onLost()
    }
    canvas.addEventListener('webglcontextlost', handle, false)
    return () => canvas.removeEventListener('webglcontextlost', handle)
  }, [gl, onLost])
  return null
}

interface GlobeSceneProps {
  progress: React.RefObject<number>
  drag: React.RefObject<DragRotation>
  /** Render loop runs only while the hero is in the viewport. */
  inView: boolean
  textureSize: '1k' | '2k' | '4k'
  sphereSegments: number
  dprMax: number
  antialias: boolean
  starCount: number
  onContextLost: () => void
}

export function GlobeScene({
  progress,
  drag,
  inView,
  textureSize,
  sphereSegments,
  dprMax,
  antialias,
  starCount,
  onContextLost,
}: GlobeSceneProps) {
  return (
    <Canvas
      dpr={[1, dprMax]}
      // Pause the render loop entirely once the hero scrolls out — the canvas
      // stays mounted for the whole page; rendering it offscreen cost GPU time
      // and janked scrolling through the sections below.
      frameloop={inView ? 'always' : 'never'}
      camera={{ position: [0, 0.5, 5.5], fov: 42, near: 0.01, far: 500 }}
      style={{ background: 'transparent' }}
      gl={{ antialias, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <ContextLossGuard onLost={onContextLost} />
      {/* Lighting */}
      <ambientLight intensity={0.22} />
      <directionalLight position={[6, 4, 4]} intensity={1.6} color="#fff8f0" />
      <directionalLight position={[-4, -2, -4]} intensity={0.18} color="#a0c8ff" />
      <pointLight position={[0, 8, 0]} intensity={0.4} color="#fff0d0" />

      {/* Stars */}
      <Stars radius={90} depth={70} count={starCount} factor={4} saturation={0} fade speed={0.3} />

      {/* Camera animator — drives position from scroll progress */}
      <CameraAnimator progress={progress} />

      {/* Earth + atmosphere + Ayutthaya marker */}
      <Suspense fallback={null}>
        <EarthGlobe
          progress={progress}
          drag={drag}
          textureSize={textureSize}
          sphereSegments={sphereSegments}
        />
      </Suspense>
    </Canvas>
  )
}
