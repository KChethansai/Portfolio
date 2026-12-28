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

export function setNativeScroll() {
  if (typeof window === 'undefined') return
  const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  setScroll(0, 1, window.scrollY, limit)
}

export function isScrolling() {
  return Math.abs(scrollState.velocity) > 0.4
}
