'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'

// Ayutthaya: 14.35°N, 100.58°E
// Three.js SphereGeometry: phi = π + lon_rad, theta = π/2 − lat_rad
// x = −cos(phi)·sin(theta), y = cos(theta), z = sin(phi)·sin(theta)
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
  const coneRef = useRef<THREE.Mesh>(null)
  const ringInnerRef = useRef<THREE.Mesh>(null)
  const ringOuterRef = useRef<THREE.Mesh>(null)
  const dotRef = useRef<THREE.Mesh>(null)
  const labelRef = useRef<HTMLDivElement>(null)

  const pos    = latLonToVec3(LAT, LON, globeRadius)
  const normal = pos.clone().normalize()

  const quat = new THREE.Quaternion()
  quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)

  const markerPos = pos.clone().multiplyScalar(1.02)

  useFrame(({ clock }) => {
    const p = progress.current
    // Fade in during progress 0.25→0.40, fully visible after
    const vis = p < 0.25 ? 0 : p < 0.40 ? (p - 0.25) / 0.15 : 1
    const t   = clock.elapsedTime

    // Glowing dot
    if (dotRef.current) {
      dotRef.current.visible = vis > 0.01
      dotRef.current.scale.setScalar(vis)
    }
    // Cone pin
    if (coneRef.current) {
      const bob = vis * (1 + Math.sin(t * 2.5) * 0.08)
      coneRef.current.scale.setScalar(bob)
      coneRef.current.visible = vis > 0.01
    }
    // Inner ring pulse
    if (ringInnerRef.current) {
      const pulse = vis * (1 + Math.sin(t * 3.5) * 0.25)
      ringInnerRef.current.scale.setScalar(pulse)
      ringInnerRef.current.visible = vis > 0.01
      const m = ringInnerRef.current.material as THREE.MeshBasicMaterial
      m.opacity = vis * 0.7
    }
    // Outer ring slower pulse
    if (ringOuterRef.current) {
      const pulse = vis * (1 + Math.sin(t * 2.2 + 1) * 0.35)
      ringOuterRef.current.scale.setScalar(pulse)
      ringOuterRef.current.visible = vis > 0.01
      const m = ringOuterRef.current.material as THREE.MeshBasicMaterial
      m.opacity = vis * 0.35
    }
    // Label fade
    if (labelRef.current) {
      labelRef.current.style.opacity = String(vis)
    }
  })

  return (
    <group position={markerPos} quaternion={quat}>
      {/* Base glow dot */}
      <mesh ref={dotRef} scale={0}>
        <circleGeometry args={[0.018, 16]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0.9} />
      </mesh>

      {/* Pin cone */}
      <mesh ref={coneRef} position={[0, 0.055, 0]} scale={0}>
        <coneGeometry args={[0.018, 0.055, 8]} />
        <meshStandardMaterial color="#B86B4B" emissive="#B86B4B" emissiveIntensity={0.5} />
      </mesh>

      {/* Inner pulsing ring */}
      <mesh ref={ringInnerRef} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
        <ringGeometry args={[0.025, 0.038, 32]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Outer pulsing ring */}
      <mesh ref={ringOuterRef} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
        <ringGeometry args={[0.045, 0.058, 32]} />
        <meshBasicMaterial color="#C89B4A" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* HTML label — floats above the marker */}
      <Html
        position={[0, 0.16, 0]}
        center
        distanceFactor={2.5}
        zIndexRange={[10, 20]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          ref={labelRef}
          style={{ opacity: 0, transition: 'opacity 0.4s' }}
          className="whitespace-nowrap select-none"
        >
          <div className="bg-cream/95 backdrop-blur-sm rounded-full px-3 py-1 shadow-float border border-sand/60 flex items-center gap-1.5">
            <span className="text-terracotta text-xs">📍</span>
            <span className="text-xs font-body font-semibold text-brown">Ayutthaya, Thailand</span>
          </div>
          {/* Connector line */}
          <div className="mx-auto mt-0.5 w-px h-4 bg-gold/60" />
        </div>
      </Html>
    </group>
  )
}
