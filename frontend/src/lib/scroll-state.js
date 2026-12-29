// One shared scroll source. Written once per Lenis frame (or per native
// scroll under reduced motion), read inside the single GSAP ticker.
// No React state, no per-component listeners.

export const scrollState = {
  velocity: 0,
  smoothedVel: 0, // |velocity| in px/s, exponentially smoothed over dt
  direction: 1,
  progress: 0,
  scroll: 0,
  limit: 1,
  teleporting: false,
  teleportGen: 0,
}

let lastSampleY = null
let lastSampleT = null
let lastNativeY = null

function updateSmoothedVel(scroll, nowMs) {
  if (lastSampleY === null || lastSampleT === null) {
    lastSampleY = scroll
    lastSampleT = nowMs
    return
  }
  const dt = (nowMs - lastSampleT) / 1000
  if (dt < 0.0005) return
  const clampedDt = Math.min(0.1, dt)
  const instVel = Math.abs(scroll - lastSampleY) / clampedDt
  // Fast attack (k=14/s) so flings attenuate immediately; smooth release (k=7/s)
  // so morphs glide back to full fidelity without popping.
  const k = instVel > scrollState.smoothedVel ? 14 : 7
  scrollState.smoothedVel += (instVel - scrollState.smoothedVel) * (1 - Math.exp(-k * clampedDt))
  lastSampleY = scroll
  lastSampleT = nowMs
}

export function setScroll(velocity, direction, scroll, limit) {
  scrollState.velocity = velocity
  scrollState.direction = direction
  scrollState.scroll = scroll
  scrollState.limit = limit
  scrollState.progress = limit > 0 ? scroll / limit : 0
  if (!scrollState.teleporting && typeof performance !== 'undefined') {
    updateSmoothedVel(scroll, performance.now())
  }
}

export function decaySmoothedVelocity(deltaMs) {
  if (scrollState.smoothedVel <= 0.5) {
    scrollState.smoothedVel = 0
    return
  }
  const dt = Math.min(0.05, Math.max(0.0001, (deltaMs || 1000 / 60) / 1000))
  scrollState.smoothedVel *= Math.exp(-9 * dt)
  if (scrollState.smoothedVel < 1) scrollState.smoothedVel = 0
}

export function beginTeleport() {
  scrollState.teleportGen += 1
  scrollState.teleporting = true
  scrollState.velocity = 0
  scrollState.smoothedVel = 0
  lastSampleY = null
  lastSampleT = null
  lastNativeY = null
  return scrollState.teleportGen
}

export function endTeleport(gen, landedY, limit) {
  if (gen !== scrollState.teleportGen) return
  scrollState.teleporting = false
  scrollState.velocity = 0
  scrollState.smoothedVel = 0
  if (typeof landedY === 'number') {
    scrollState.scroll = landedY
    if (typeof limit === 'number') {
      scrollState.limit = limit
      scrollState.progress = limit > 0 ? landedY / limit : 0
    }
    lastSampleY = landedY
    lastNativeY = landedY
    lastSampleT = typeof performance !== 'undefined' ? performance.now() : null
  }
}

export function setNativeScroll() {
  if (typeof window === 'undefined') return
  const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  const y = window.scrollY
  const delta = lastNativeY === null ? 0 : y - lastNativeY
  lastNativeY = y
  setScroll(delta, delta < 0 ? -1 : 1, y, limit)
}

export function isScrolling() {
  return Math.abs(scrollState.velocity) > 0.4
}
