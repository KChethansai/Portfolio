// One shared scroll source. Written once per Lenis frame (or per native
// scroll under reduced motion), read inside the single GSAP ticker.
// No React state, no per-component listeners.

export const scrollState = {
  velocity: 0,
  direction: 1,
  progress: 0,
  scroll: 0,
  limit: 1,
}

export function setScroll(velocity, direction, scroll, limit) {
  scrollState.velocity = velocity
  scrollState.direction = direction
  scrollState.scroll = scroll
  scrollState.limit = limit
  scrollState.progress = limit > 0 ? scroll / limit : 0
}

let lastNativeY = null

export function setNativeScroll() {
  if (typeof window === 'undefined') return
  const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  const y = window.scrollY
  // Direction/velocity from position delta so native (reduced-motion)
  // scrolling reports the same state shape Lenis writes.
  const delta = lastNativeY === null ? 0 : y - lastNativeY
  lastNativeY = y
  setScroll(delta, delta < 0 ? -1 : 1, y, limit)
}

export function isScrolling() {
  return Math.abs(scrollState.velocity) > 0.4
}
