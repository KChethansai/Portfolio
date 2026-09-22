import { useEffect, useState } from 'react'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

// Device performance tier: 'low' | 'mid' | 'high'. Computed once.
// Unknown hardware is NOT low-end: navigator.deviceMemory is Chromium-only
// (undefined on Firefox/Safari) and missing signals abstain — only positive
// evidence of weak hardware grades 'low'. (Bug history: `?? 4` + `<= 4`
// forced every non-Chromium browser to 'low', silently killing all 3D.)
let cachedTier = null
function computeTier() {
  if (cachedTier) return cachedTier
  const narrow = window.matchMedia('(max-width: 768px)').matches
  if (narrow) {
    cachedTier = 'low'
  } else {
    const cores = navigator.hardwareConcurrency
    const mem = navigator.deviceMemory
    if ((cores != null && cores <= 4) || (mem != null && mem <= 4)) cachedTier = 'low'
    else if (cores != null && cores > 8) cachedTier = 'high'
    else cachedTier = 'mid'
  }
  return cachedTier
}

export function useDeviceCapability() {
  return useState(() => (typeof window === 'undefined' ? 'mid' : computeTier()))[0]
}
