'use client'

import { hostel } from '@/lib/hostel'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { markerVisibility } from './cameraPath'

// Ayutthaya: 14.35°N, 100.58°E
const LAT = hostel.latitude * (Math.PI / 180)
const LON = hostel.longitude * (Math.PI / 180)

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

  const pos    = latLonToVec3(LAT, LON, globeRadius)
  const normal = pos.clone().normalize()

  const quat = new THREE.Quaternion()
  quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)

  const markerPos = pos.clone().multiplyScalar(1.015)

  useFrame(({ clock }) => {
    const vis = markerVisibility(progress.current)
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

      {/* No text label here — the phase overlays already name Ayutthaya, and a
          screen-anchored label scaled into a banner at close zoom, colliding
          with the overlay copy. The gold beacon + rings mark the spot alone. */}
    </group>
  )
}
