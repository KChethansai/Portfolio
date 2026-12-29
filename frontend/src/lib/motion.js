// Shared motion system — ONE easing + durations for every effect.
// Mirrors the CSS tokens (--ease, --dur-* in index.css).
// All animation is transform/opacity only; no React state per frame.
// Call these inside a gsap.context() so cleanup kills every trigger.
//
// Section-reveal rules (applied uniformly; intentional exceptions noted
// where the owning component documents them):
// - One reveal system per element: an element is either line-revealed,
//   fade-revealed, morph-owned (CleanMorphStage seams) or scrub-linked
//   (Experience rail, project stack) — never two at once.
// - Entrance reveals are one-time (once:true) and direction-independent:
//   scrolling back up never re-hides or replays them.
// - Scroll-linked (scrub) motion is a pure function of scrollY, so it
//   reverses coherently and can be interrupted at any position.
// - `start` may be a string ('top 85%'), an absolute scroll px number,
//   or a function of the trigger element returning either (evaluated on
//   ScrollTrigger.refresh) — Contact uses the last form because the
//   fixed desktop footer has no meaningful in-flow viewport position.
import { gsap } from './gsap'

export const EASE = 'power3.out'
export const EASE_INOUT = 'power3.inOut'
// Every text block finishes revealing within 300 ms of its trigger:
// lines = DUR_LINE + stagger * (n - 1) <= 0.22 + 0.03 * 2 = 0.28 s (3 lines max),
// fades = DUR_FADE = 0.28 s. No element carries two reveal systems.
export const DUR_LINE = 0.22
export const DUR_FADE = 0.28
export const DUR_FAST = 0.35

const resolveStart = (start, el) => (typeof start === 'function' ? start(el) : start)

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
        scrollTrigger: { trigger: group, start: () => resolveStart(start, group), once: true },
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
        scrollTrigger: { trigger: el, start: () => resolveStart(start, el), once: true },
      },
    )
  })
}
