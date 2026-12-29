// Single Lenis instance, driven by GSAP's ticker. There is exactly one RAF
// loop for smooth scroll + ScrollTrigger + velocity marquees.
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'
import { setNativeScroll, setScroll } from './scroll-state'

let lenis = null
let tickerFn = null
let nativeHandler = null

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function onNativeScroll() {
  setNativeScroll()
}

export function initLenis() {
  if (typeof window === 'undefined' || lenis) return lenis

  // Reduced motion: native scroll, no smoothing, no velocity effects.
  if (prefersReduced()) {
    setNativeScroll()
    nativeHandler = onNativeScroll
    window.addEventListener('scroll', nativeHandler, { passive: true })
    window.addEventListener('resize', nativeHandler, { passive: true })
    return null
  }

  lenis = new Lenis({
    autoRaf: false,
    lerp: 0.12,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: 1,
    touchMultiplier: 1.1,
    anchors: false,
  })

  lenis.on('scroll', (e) => {
    ScrollTrigger.update()
    setScroll(e.velocity, e.direction, e.animatedScroll ?? e.scroll, e.limit)
  })

  tickerFn = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(tickerFn)
  gsap.ticker.lagSmoothing(0)

  setScroll(0, 1, 0, lenis.limit || 1)

  return lenis
}

export function getLenis() {
  return lenis
}

export function scrollTo(target, options = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return
  const isFixedFooter = getComputedStyle(el).position === 'fixed'
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const dest = isFixedFooter ? maxScroll : el
  let offset = el.hasAttribute('data-morph-anchor') || isFixedFooter ? 0 : -72
  // In morph mode, land Experience/Skills/Badges in the rest plateau after
  // their (tall-section-delayed) seams instead of mid-seam — the -72 offset
  // lands inside those seams. Seam ends with the guard are at top + 0.075H,
  // so +0.12H sits safely in the plateau before the next seam.
  if (['experience', 'skills', 'badges'].includes(el.id) && document.getElementById('cm-track')) {
    offset = Math.round(window.innerHeight * 0.12)
  }
  if (lenis) {
    lenis.scrollTo(dest, {
      offset,
      duration: 1.35,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      ...options,
    })
    return
  }
  const top = isFixedFooter ? maxScroll : el.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top, behavior: 'auto' })
}

export function scrollToTop() {
  if (lenis) {
    lenis.scrollTo(0, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 4) })
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
}

export function stopScroll() {
  if (lenis) {
    lenis.stop()
    return
  }
  document.documentElement.style.overflow = 'hidden'
}

export function startScroll() {
  if (lenis) {
    lenis.start()
    return
  }
  document.documentElement.style.overflow = ''
}

export function refreshScroll() {
  ScrollTrigger.refresh()
}

export function destroyLenis() {
  if (tickerFn) gsap.ticker.remove(tickerFn)
  tickerFn = null
  if (nativeHandler) {
    window.removeEventListener('scroll', nativeHandler)
    window.removeEventListener('resize', nativeHandler)
    nativeHandler = null
  }
  if (lenis) {
    lenis.destroy()
    lenis = null
  }
}

if (import.meta.hot) {
  import.meta.hot.dispose(destroyLenis)
}
