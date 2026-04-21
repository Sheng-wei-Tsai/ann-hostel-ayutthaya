'use client'

import { useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Fresnel atmosphere — thin blue halo that appears around the globe's rim
// rendered as a slightly-larger sphere on the BACK side so it surrounds earth.
const VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vWorldPos    = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position  = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform vec3 uCameraPos;
  uniform float uOpacity;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3  viewDir   = normalize(uCameraPos - vWorldPos);
    float rim       = 1.0 - max(dot(vWorldNormal, viewDir), 0.0);
    float intensity = pow(rim, 3.2) * 1.4 * uOpacity;
    gl_FragColor    = vec4(0.28, 0.58, 1.0, clamp(intensity, 0.0, 1.0));
  }
`

export function AtmosphereGlow({ radius = 1.025 }: { radius?: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const { camera } = useThree()

  useFrame(() => {
    const mat = matRef.current
    if (!mat) return
    const u = mat.uniforms['uCameraPos']
    if (u) u.value.copy(camera.position)
  })

  return (
    <mesh>
      <sphereGeometry args={[radius, 64, 32]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.FrontSide}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={{
          uCameraPos: { value: new THREE.Vector3() },
          uOpacity:   { value: 0.9 },
        }}
      />
    </mesh>
  )
}
