'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'

// Ayutthaya: 14.35°N, 100.58°E
const LAT = 14.35 * (Math.PI / 180)
const LON = 100.58 * (Math.PI / 180)

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi   = Math.PI + lon
  const theta = Math.PI / 2 - lat
  return new THREE.Vector3(
    -r * Math.cos(phi) * Math.sin(theta),
     r * Math.cos(theta),
     r * Math.sin(phi) * Math.sin(theta),
  )
}

interface ThailandMarkerProps {
  progress: React.RefObject<number>
  globeRadius: number
}

export function ThailandMarker({ progress, globeRadius }: ThailandMarkerProps) {
  const beaconRef = useRef<THREE.Mesh>(null)
  const ring1Ref  = useRef<THREE.Mesh>(null)
  const ring2Ref  = useRef<THREE.Mesh>(null)
  const ring3Ref  = useRef<THREE.Mesh>(null)
  const labelRef  = useRef<HTMLDivElement>(null)

  const pos    = latLonToVec3(LAT, LON, globeRadius)
  const normal = pos.clone().normalize()

  const quat = new THREE.Quaternion()
  quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)

  const markerPos = pos.clone().multiplyScalar(1.015)

  useFrame(({ clock }) => {
    const p   = progress.current
    const vis = p < 0.25 ? 0 : p < 0.40 ? (p - 0.25) / 0.15 : 1
    const t   = clock.elapsedTime

    // Beacon: gentle bob
    if (beaconRef.current) {
      beaconRef.current.visible = vis > 0.01
      const bob = 1 + Math.sin(t * 2.8) * 0.06
      beaconRef.current.scale.setScalar(vis * bob)
    }

    // Three ripple rings expanding outward and fading — offset in cycle by 1/3
    const rings = [ring1Ref, ring2Ref, ring3Ref]
    rings.forEach((ref, i) => {
      if (!ref.current) return
      ref.current.visible = vis > 0.01
      const cycle   = ((t * 0.65 + i / 3) % 1)   // 0→1 looping
      const scale   = vis * (0.8 + cycle * 2.4)
      const opacity = vis * (1 - cycle) * 0.5
      ref.current.scale.setScalar(scale)
      ;(ref.current.material as THREE.MeshBasicMaterial).opacity = opacity
    })

    if (labelRef.current) {
      labelRef.current.style.opacity = String(vis)
    }
  })

  return (
    <group position={markerPos} quaternion={quat}>
      {/* Gold emissive beacon sphere */}
      <mesh ref={beaconRef} position={[0, 0.022, 0]} scale={0}>
        <sphereGeometry args={[0.022, 16, 16]} />
        <meshStandardMaterial
          color="#C89B4A"
          emissive="#C89B4A"
          emissiveIntensity={1.1}
          roughness={0.15}
          metalness={0.65}
        />
      </mesh>

      {/* Ripple ring 1 */}
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
        <ringGeometry args={[0.026, 0.036, 40]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Ripple ring 2 */}
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
        <ringGeometry args={[0.026, 0.036, 40]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Ripple ring 3 */}
      <mesh ref={ring3Ref} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
        <ringGeometry args={[0.026, 0.036, 40]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      {/* HTML label — floats above the marker */}
      <Html
        position={[0, 0.19, 0]}
        center
        distanceFactor={2.5}
        zIndexRange={[10, 20]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          ref={labelRef}
          style={{ opacity: 0, transition: 'opacity 0.4s' }}
          className="whitespace-nowrap select-none flex flex-col items-center"
        >
          <div className="bg-charcoal/85 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-float border border-gold/35 flex items-center gap-1.5">
            <svg width="10" height="13" viewBox="0 0 10 13" fill="none" aria-hidden="true" className="shrink-0">
              <path d="M5 0C2.24 0 0 2.24 0 5c0 3.75 5 8 5 8s5-4.25 5-8c0-2.76-2.24-5-5-5z" fill="#C89B4A"/>
              <circle cx="5" cy="5" r="2" fill="#FAF4E7"/>
            </svg>
            <span className="text-xs font-body font-semibold text-cream/90">Ayutthaya, Thailand</span>
          </div>
          <div className="mx-auto mt-0.5 w-px h-4 bg-gold/50" />
        </div>
      </Html>
    </group>
  )
}
