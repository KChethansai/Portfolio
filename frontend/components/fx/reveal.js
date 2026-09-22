// Shared scroll-reveal primitives. Everything animated here is IN-FLOW.
// Entrances use expo.out (cubic-bezier(0.16,1,0.3,1) family) per the
// PortRef motion audit; exits stay snappy power3.in. All triggers fire once.
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

// Masked line-rise for giant titles. Target spans must sit inside
// `overflow-hidden` line wrappers (see SectionTitle `.rise-line`).
// Fires once when the heading block enters.
export function useRiseLines(rootRef, selector = '.rise-line > span') {
  useGSAP(() => {
    const root = rootRef.current
    if (!root) return
    const lines = root.querySelectorAll(selector)
    if (!lines.length) return
    if (prefersReduced()) return
    gsap.fromTo(
      lines,
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.09,
        scrollTrigger: { trigger: root, start: 'top 88%', once: true },
      },
    )
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }, [])
}

// Staggered entrance for repeated items (timeline entries, table rows,
// grid tiles). Items animate as a batch on enter with a 0.09 stagger —
// the PortRef menu-wipe cascade rhythm, applied to scroll.
export function useStaggerReveal(rootRef, selector, { start = 'top 90%', y = 28 } = {}) {
  useGSAP(() => {
    const root = rootRef.current
    if (!root) return
    const items = root.querySelectorAll(selector)
    if (!items.length) return
    if (prefersReduced()) return
    gsap.set(items, { y, autoAlpha: 0 })
    const batch = ScrollTrigger.batch(items, {
      start,
      once: true,
      onEnter: (entered) =>
        gsap.to(entered, {
          y: 0,
          autoAlpha: 1,
          duration: 1,
          ease: 'expo.out',
          stagger: 0.09,
          overwrite: true,
        }),
    })
    // Lazy sections mount after layout settles; refresh so batch starts
    // match final positions (hash jump / font load / image shift).
    requestAnimationFrame(() => ScrollTrigger.refresh())
    return () => batch.forEach((st) => st.kill())
  }, [])
}

// Reduced-motion: skip scroll choreography, set final states instantly.
const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Lime wipe for SMALL labels only. Fires once — never re-triggers on
// re-enter. Target must be an in-flow element inside a
// `relative w-fit overflow-hidden` wrapper.
export function useHighlightWipe(selector, triggerStart = 'top 90%', inDuration = 0.6) {
  useGSAP(() => {
    if (prefersReduced()) {
      gsap.set(selector, { scaleX: 0 })
      return
    }
    gsap.utils.toArray(selector).forEach((highlight) => {
      gsap.set(highlight, { scaleX: 0, transformOrigin: 'left center' })
      gsap
        .timeline({
          scrollTrigger: {
            trigger: highlight.parentElement,
            start: triggerStart,
            toggleActions: 'play none none none',
          },
        })
        .to(highlight, { scaleX: 1, duration: inDuration, ease: 'expo.out' })
        .to(highlight, {
          scaleX: 0,
          transformOrigin: 'right center',
          duration: 0.6,
          ease: 'power3.in',
          delay: 0.15,
        })
    })
  }, [])
}
