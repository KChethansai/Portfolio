// SCATTERED ACCENTS — one per section (Career / Projects / Badges). Same
// phosphor shader family at a per-section seed, plus a drei Float-drifted
// phosphor line drawn from custom sine-curve points (no stock primitive,
// custom lime treatment). Small canvas, DPR 1, pauses off-screen via the
// shared FieldCanvas observer. Reference: R3F demand-pattern accents that
// echo the hero language instead of demoing new ideas.
import { useMemo } from 'react'
import * as THREE from 'three'
import { Float, Line } from '@react-three/drei'
import FieldCanvas from './FieldCanvas'

function PhosphorThread() {
  const points = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * Math.PI * 2
      pts.push(
        new THREE.Vector3(
          Math.cos(t) * (1.6 + Math.sin(t * 3) * 0.35),
          Math.sin(t * 2) * 0.9,
          Math.sin(t * 3) * 0.3,
        ),
      )
    }
    return pts
  }, [])
  return (
    <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.6}>
      <Line points={points} color="#d2ff00" transparent opacity={0.35} lineWidth={1} />
    </Float>
  )
}

export default function SectionAccent({ seed = 0, className = '' }) {
  return (
    <FieldCanvas seed={seed} intensity={0.7} dpr={1} className={className}>
      <PhosphorThread />
    </FieldCanvas>
  )
}
