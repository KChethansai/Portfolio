// Shared R3F wrapper for every field-system placement. Tier/reduced-motion
// gates render a static gradient (same rule as the goo); live canvases pause
// off-screen via IntersectionObserver. Uniforms are driven per-frame from the
// shared pointer + scroll sources — no per-component listeners.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { FIELD_VERT, FIELD_FRAG, createFieldUniforms } from '@/lib/field-shaders'
import { attachPointer, pointerX, pointerY } from '@/lib/pointer'
import { attachScroll, scrollProgress } from '@/lib/field-state'
import { useDeviceCapability, useReducedMotion } from '@/lib/performance'

export function FieldQuad({ seed = 0, intensity = 1 }) {
  const size = useThreeSafe()
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: createFieldUniforms({ seed, intensity }),
        vertexShader: FIELD_VERT,
        fragmentShader: FIELD_FRAG,
      }),
    [seed, intensity],
  )

  useEffect(() => attachPointer(), [])
  useEffect(() => attachScroll(), [])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state) => {
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    const px = pointerX.get()
    const py = pointerY.get()
    u.uPointer.value[0] = px
    u.uPointer.value[1] = py
    u.uScroll.value = scrollProgress.get()
    u.uRes.value[0] = size.width
    u.uRes.value[1] = size.height
  })

  return (
    <mesh material={material}>
      <planeGeometry args={[10, 10]} />
    </mesh>
  )
}

// useThree outside Canvas throws — FieldQuad is always under Canvas, so a
// direct import is safe. Selector returns the stable store object (never a
// fresh wrapper) so zustand snapshot caching holds and canvases don't
// re-render-loop.
function useThreeSafe() {
  return useThree((s) => s.size)
}

export function StaticField({ className = '' }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 78% 18%, rgba(210, 255, 0, 0.08), transparent 70%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 50% 50%, rgba(255, 255, 255, 0.06), transparent 70%)',
        }}
      />
    </div>
  )
}

export default function FieldCanvas({
  seed = 0,
  intensity = 1,
  dpr = [1, 1.5],
  className = '',
  children,
}) {
  const reduced = useReducedMotion()
  const tier = useDeviceCapability()
  const wrapRef = useRef(null)
  const [running, setRunning] = useState(true)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => setRunning(entries[0].isIntersecting),
      { threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (reduced || tier === 'low') return <StaticField className={className} />

  return (
    <div ref={wrapRef} aria-hidden className={`field-canvas pointer-events-none absolute inset-0 ${className}`}>
      <Canvas
        frameloop={running ? 'always' : 'never'}
        dpr={dpr}
        gl={{ antialias: false, alpha: false, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 5], fov: 75 }}
      >
        <FieldQuad seed={seed} intensity={intensity} />
        {children}
      </Canvas>
    </div>
  )
}
