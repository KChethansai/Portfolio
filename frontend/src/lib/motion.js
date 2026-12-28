// Shared motion system — ONE easing + durations for every effect.
// Mirrors the CSS tokens (--ease, --dur-* in index.css).
// All animation is transform/opacity only; no React state per frame.
// Call these inside a gsap.context() so cleanup kills every trigger.
import { gsap } from './gsap'

export const EASE = 'expo.out'
export const EASE_INOUT = 'power3.inOut'
export const EASE_MORPH = 'power2.inOut'
export const DUR_LINE = 1.15
export const DUR_FADE = 0.9
export const DUR_FAST = 0.35

/**
 * Shared scroll-morph phase windows (normalized 0 -> 1 progress).
 * Every morph follows the same beat: text out -> shape into intermediate ->
 * brief readable hold -> shape into target -> text in.
 */
export const MORPH_TIMING = {
  textOut: [0.0, 0.16],
  toMid: [0.14, 0.46],
  holdMid: [0.46, 0.54],
  toEnd: [0.54, 0.86],
  textIn: [0.84, 1.0],
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a, b, t) => a + (b - a) * t

/** Normalized progress within a sub-window [start, end], optionally eased. */
export function segProgress(p, [start, end], easeFn) {
  const t = clamp01((p - start) / (end - start || 1))
  return easeFn ? easeFn(t) : t
}

/**
 * Exact rounded-rect SVG path (cubic Bezier corners, constant topology).
 * Keeps MorphSVGPlugin interpolation smooth and corner-radius accurate
 * for rectangles, pills, horizontal bars, circles, and lines.
 */
export function roundedRectPath(x, y, w, h, r = 0) {
  const rw = Math.max(1, w)
  const rh = Math.max(1, h)
  const rr = Math.max(0, Math.min(r, rw / 2, rh / 2))
  const k = 0.5522847498307936
  const c = rr * k
  const x0 = x
  const y0 = y
  const x1 = x + rw
  const y1 = y + rh
  const fmt = (n) => n.toFixed(2)
  return [
    `M${fmt(x0 + rr)},${fmt(y0)}`,
    `L${fmt(x1 - rr)},${fmt(y0)}`,
    `C${fmt(x1 - rr + c)},${fmt(y0)} ${fmt(x1)},${fmt(y0 + rr - c)} ${fmt(x1)},${fmt(y0 + rr)}`,
    `L${fmt(x1)},${fmt(y1 - rr)}`,
    `C${fmt(x1)},${fmt(y1 - rr + c)} ${fmt(x1 - rr + c)},${fmt(y1)} ${fmt(x1 - rr)},${fmt(y1)}`,
    `L${fmt(x0 + rr)},${fmt(y1)}`,
    `C${fmt(x0 + rr - c)},${fmt(y1)} ${fmt(x0)},${fmt(y1 - rr + c)} ${fmt(x0)},${fmt(y1 - rr)}`,
    `L${fmt(x0)},${fmt(y0 + rr)}`,
    `C${fmt(x0)},${fmt(y0 + rr - c)} ${fmt(x0 + rr - c)},${fmt(y0)} ${fmt(x0 + rr)},${fmt(y0)}`,
    'Z',
  ].join('')
}

/** Lerp hex color strings (#RRGGBB) cleanly without allocating objects. */
export function lerpColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16)
  const b = parseInt(hexB.slice(1), 16)
  const ar = (a >> 16) & 255
  const ag = (a >> 8) & 255
  const ab = a & 255
  const br = (b >> 16) & 255
  const bg = (b >> 8) & 255
  const bb = b & 255
  const r = Math.round(lerp(ar, br, t))
  const g = Math.round(lerp(ag, bg, t))
  const bl = Math.round(lerp(ab, bb, t))
  return `rgb(${r},${g},${bl})`
}

/** Headings reveal line by line from behind a mask ([data-lines] group). */
export function revealLines(scope, { start = 'top 85%' } = {}) {
  if (!scope) return
  gsap.utils.toArray('[data-lines]', scope).forEach((group) => {
    const inners = group.querySelectorAll('[data-line-inner]')
    if (!inners.length) return
    gsap.fromTo(
      inners,
      { yPercent: 115 },
      {
        yPercent: 0,
        duration: DUR_LINE,
        stagger: 0.09,
        ease: EASE,
        scrollTrigger: { trigger: group, start, once: true },
      },
    )
  })
}

/** Quiet rise/fade for blocks marked [data-fade]. */
export function revealFades(scope, { start = 'top 85%' } = {}) {
  if (!scope) return
  gsap.utils.toArray('[data-fade]', scope).forEach((el) => {
    gsap.fromTo(
      el,
      { y: 24, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: DUR_FADE,
        ease: EASE,
        scrollTrigger: { trigger: el, start, once: true },
      },
    )
  })
}
