// Shared motion system — ONE easing + durations for every effect.
// Mirrors the CSS tokens (--ease, --dur-* in index.css).
// All animation is transform/opacity only; no React state per frame.
// Call these inside a gsap.context() so cleanup kills every trigger.
import { gsap } from './gsap'

export const EASE = 'expo.out'
export const EASE_INOUT = 'power3.inOut'
export const EASE_MORPH = 'power3.inOut'
export const SCRUB_SMOOTH = 0.6
export const DUR_LINE = 1.15
export const DUR_FADE = 0.9
export const DUR_FAST = 0.35

/** Dark material palette tokens used by component-local SVG morph surfaces. */
export const MORPH_COLORS = {
  surface: '#1A1A1A',
  surface2: '#1F1F1F',
  line: '#2A2A2A',
  lineStrong: '#3D3D3A',
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a, b, t) => a + (b - a) * t

/** Normalized progress within a sub-window [start, end], optionally eased. */
export function segProgress(p, [start, end], easeFn) {
  const t = clamp01((p - start) / (end - start || 1))
  return easeFn ? easeFn(t) : t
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
