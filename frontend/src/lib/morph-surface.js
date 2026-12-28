import { gsap } from '@/lib/gsap'
import { EASE_MORPH, MORPH_COLORS, SCRUB_SMOOTH, lerp, lerpColor, segProgress } from '@/lib/motion'

/**
 * Component-local SVG surface rect matching its host element's exact box
 * (0.5px inset -> razor-sharp 1px stroke on all 4 sides, zero hand-off flash,
 * zero border stretching, zero double outline).
 *
 * Updates rect geometry strictly from its own ResizeObserver dimensions —
 * never queries layout on scroll frames.
 */
export function setRectBox(el, x, y, w, h, r, fill, fillOp, stroke, strokeOp) {
  if (!el) return
  const rw = Math.max(0, w)
  const rh = Math.max(0, h)
  const rr = Math.max(0, Math.min(r, rw / 2, rh / 2))
  el.setAttribute('x', x.toFixed(2))
  el.setAttribute('y', y.toFixed(2))
  el.setAttribute('width', rw.toFixed(2))
  el.setAttribute('height', rh.toFixed(2))
  el.setAttribute('rx', rr.toFixed(2))
  el.setAttribute('ry', rr.toFixed(2))
  if (fill !== undefined) el.setAttribute('fill', fill)
  if (fillOp !== undefined) el.setAttribute('fill-opacity', fillOp.toFixed(3))
  if (stroke !== undefined) el.setAttribute('stroke', stroke)
  if (strokeOp !== undefined) el.setAttribute('stroke-opacity', strokeOp.toFixed(3))
}

/**
 * Observes a host element's content size and keeps an SVG's viewBox locked
 * 1:1 to CSS pixels so every 1px border aligns to the exact pixel grid.
 */
export function observeSurface(host, svg, onMeasure) {
  const measure = () => {
    const r = host.getBoundingClientRect()
    // When host is sticky-scaled mid-scroll, fall back to unscaled offset size.
    const w = host.offsetWidth || r.width || 1
    const h = host.offsetHeight || r.height || 1
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    onMeasure(w, h)
  }
  measure()
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
  ro?.observe(host)
  return () => ro?.disconnect()
}

/**
 * Convenience ScrollTrigger driver using the shared weighted catch-up
 * (~0.6s scrub) and single symmetric easing family.
 */
export function createMorphDriver(triggerOpts, onUpdate) {
  const state = { p: 0 }
  const tw = gsap.to(state, {
    p: 1,
    ease: 'none',
    scrollTrigger: {
      scrub: SCRUB_SMOOTH,
      invalidateOnRefresh: true,
      ...triggerOpts,
    },
    onUpdate: () => onUpdate(state.p),
  })
  // Ensure initial state renders immediately (important for mid-page reload).
  if (tw.scrollTrigger) {
    state.p = tw.scrollTrigger.progress
  }
  onUpdate(state.p)
  return {
    destroy: () => {
      tw.scrollTrigger?.kill()
      tw.kill()
    },
    getProgress: () => state.p,
  }
}

export { EASE_MORPH, MORPH_COLORS, lerp, lerpColor, segProgress }
