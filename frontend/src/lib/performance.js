import { useEffect, useRef, useState } from 'react'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = (e) => setMatches(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

// Device tier: 'low' | 'mid' | 'high'. Missing hardware signals abstain —
// only positive evidence of weak hardware grades 'low'. Phones/tablets are
// 'low' by viewport, which keeps the WebGL budget desktop-only.
let cachedTier = null
function computeTier() {
  if (cachedTier) return cachedTier
  if (typeof window === 'undefined') return 'mid'
  const narrow = window.matchMedia('(max-width: 768px)').matches
  if (narrow) {
    cachedTier = 'low'
  } else {
    const cores = navigator.hardwareConcurrency
    const mem = navigator.deviceMemory
    if ((cores != null && cores <= 2) || (mem != null && mem <= 2)) cachedTier = 'low'
    else if (cores != null && cores > 8) cachedTier = 'high'
    else cachedTier = 'mid'
  }
  return cachedTier
}

export function useDeviceCapability() {
  return useState(() => (typeof window === 'undefined' ? 'mid' : computeTier()))[0]
}

export function useInView(options = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0].isIntersecting),
      { threshold: 0, rootMargin: '0px', ...options },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, inView]
}

export function useDocumentVisible() {
  const [visible, setVisible] = useState(
    () => typeof document !== 'undefined' && !document.hidden,
  )
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}
