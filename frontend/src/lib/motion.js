// Shared motion system — ONE easing + durations for every effect.
// Mirrors the CSS tokens (--ease, --dur-* in index.css).
// All animation is transform/opacity only; no React state per frame.
// Call these inside a gsap.context() so cleanup kills every trigger.
import { gsap } from './gsap'

export const EASE = 'power3.out'
export const EASE_INOUT = 'power3.inOut'
// Every text block finishes revealing within 300 ms of its trigger:
// lines = DUR_LINE + stagger * (n - 1) <= 0.22 + 0.03 * 2 = 0.28 s (3 lines max),
// fades = DUR_FADE = 0.28 s. No element carries two reveal systems.
export const DUR_LINE = 0.22
export const DUR_FADE = 0.28
export const DUR_FAST = 0.35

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
        stagger: 0.03,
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
      { y: 14, autoAlpha: 0 },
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
