// Shared scroll source for the field system. One rAF-throttled window
// listener (ref-counted, same pattern as pointer.js), read inside useFrame.
// Value is scroll progress in viewport heights — resolution-independent.
import { motionValue } from 'motion/react'

export const scrollProgress = motionValue(0)

let attached = 0

export function attachScroll() {
  if (typeof window === 'undefined') return () => {}
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  attached += 1
  if (attached > 1) {
    return () => {
      attached -= 1
    }
  }
  let raf = 0
  const onScroll = () => {
    if (raf) return
    raf = requestAnimationFrame(() => {
      raf = 0
      scrollProgress.set(window.scrollY / Math.max(1, window.innerHeight))
    })
  }
  scrollProgress.set(window.scrollY / Math.max(1, window.innerHeight))
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    attached -= 1
    if (attached <= 0) {
      attached = 0
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }
}
