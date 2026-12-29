// Pure marquee step math, shared by Marquee.jsx and deterministic
// frame-interval tests. Rates are per-second exponentials so the
// result depends on elapsed time, not frame count:
// - direction easing: 0.055/frame @60fps -> k=3.4/s while scrolling,
//   0.02/frame @60fps -> k=1.2/s at idle (return to forward).
// - speed boost smoothing: k=8/s toward the velocity target, so
//   stopping decays speed instead of cutting in one frame.
// NOTE: GSAP ticker delta is in MILLISECONDS (gsap-core computes
// _delta from time*1000). Callers pass deltaMs; dt is clamped to
// [0.1ms, 50ms] so a dropped/tab-hidden frame cannot jump the row.

const IDLE_SPEED_PX_S = 0.65 * 60 // previous 0.65px/frame at 60fps
const MAX_BOOST_PX_S = 8 * 60 // previous cap 8px/frame at 60fps

export function createMarqueeState(copyW = 1) {
  return { x: 0, dir: 1, boost: 0, copyW: copyW || 1 }
}

/**
 * Advance marquee state by one ticker delta.
 * @param {{x:number,dir:number,boost:number,copyW:number}} s mutated in place
 * @param {{velocity:number,direction:number}} scroll shared scroll state
 * @param {number} deltaMs GSAP ticker delta in milliseconds
 * @returns the same state object
 */
export function marqueeStep(s, scroll, deltaMs) {
  const dt = Math.min(0.05, Math.max(0.0001, (deltaMs || 1000 / 60) / 1000))
  const vel = Math.abs(scroll.velocity)
  const scrolling = vel > 0.4
  const dirTarget = scrolling ? scroll.direction : 1
  const dirK = scrolling ? 3.4 : 1.2
  s.dir += (dirTarget - s.dir) * (1 - Math.exp(-dirK * dt))
  const boostTarget = scrolling ? Math.min(vel * 1.15 * 60, MAX_BOOST_PX_S) : 0
  s.boost += (boostTarget - s.boost) * (1 - Math.exp(-8 * dt))
  const speed = IDLE_SPEED_PX_S + s.boost
  s.x -= speed * s.dir * dt
  if (s.copyW > 0) {
    while (s.x <= -s.copyW) s.x += s.copyW
    while (s.x > 0) s.x -= s.copyW
  }
  return s
}
