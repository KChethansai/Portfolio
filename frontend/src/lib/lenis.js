// Single Lenis instance, driven by GSAP's ticker. There is exactly one RAF
// loop for smooth scroll + ScrollTrigger + velocity marquees.
//
// This module also owns the ONE centralized navigation controller
// (navigateTo): every internal link/button — header logo, menu, footer,
// hero CTA, scroll cue, back-to-top, initial hash — goes through it, so
// smooth scrolling always drives the real scroll-linked animations and
// no component hardcodes its own scroll logic, delays or hash handling.
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'
import {
  beginTeleport,
  decaySmoothedVelocity,
  endTeleport,
  scrollState,
  setNativeScroll,
  setScroll,
} from './scroll-state'
import { getMorphEntry } from './morph-registry'

let lenis = null
let tickerFn = null
let nativeHandler = null
let reducedMq = null
let reducedHandler = null
let initialized = false

// Active programmatic navigation. A token guarantees only the latest
// navigateTo() can complete/settle; rapid clicks supersede instead of
// competing, and a user interrupt (wheel/touch/pointer/keys) cancels the
// programmatic scroll and hands control back at the current position.
let navToken = 0
let activeNav = null // { token, resolve, cleanup }

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function onNativeScroll() {
  setNativeScroll()
}

function createLenis() {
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
    if (scrollState.teleporting) return
    ScrollTrigger.update()
    setScroll(e.velocity, e.direction, e.animatedScroll ?? e.scroll, e.limit)
  })

  tickerFn = (time, deltaMs) => {
    lenis.raf(time * 1000)
    if (!scrollState.teleporting) decaySmoothedVelocity(deltaMs)
  }
  gsap.ticker.add(tickerFn)
  gsap.ticker.lagSmoothing(0)

  setScroll(0, 1, window.scrollY || 0, lenis.limit || 1)
  return lenis
}

function teardownLenis() {
  if (tickerFn) gsap.ticker.remove(tickerFn)
  tickerFn = null
  if (lenis) {
    lenis.destroy()
    lenis = null
  }
}

function installNative() {
  if (nativeHandler) return
  setNativeScroll()
  nativeHandler = onNativeScroll
  window.addEventListener('scroll', nativeHandler, { passive: true })
  window.addEventListener('resize', nativeHandler, { passive: true })
}

function teardownNative() {
  if (!nativeHandler) return
  window.removeEventListener('scroll', nativeHandler)
  window.removeEventListener('resize', nativeHandler)
  nativeHandler = null
}

// Reduced-motion toggled mid-session: tear down whichever engine is
// active and install the other, so no incorrectly configured scrolling
// engine is ever left running. A mid-flight programmatic scroll is
// cancelled (its promise settles as cancelled) at the current position.
function onReducedMotionChange(e) {
  cancelActiveNav('reduced-motion-change')
  if (e.matches) {
    teardownLenis()
    installNative()
  } else {
    teardownNative()
    createLenis()
    ScrollTrigger.refresh()
  }
}

export function initLenis() {
  if (typeof window === 'undefined' || initialized) return lenis
  initialized = true

  reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedHandler = onReducedMotionChange
  reducedMq.addEventListener('change', reducedHandler)

  // Reduced motion: native scroll, no smoothing, no velocity effects.
  if (reducedMq.matches) {
    installNative()
    return null
  }
  return createLenis()
}

export function getLenis() {
  return lenis
}

const SCROLL_KEYS = new Set([
  'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ',
])

function cancelActiveNav(reason) {
  navToken++
  if (!activeNav) return
  const nav = activeNav
  activeNav = null
  nav.cleanup?.()
  nav.resolve({ completed: false, cancelled: true, reason })
}

function settleActiveNav(token, result) {
  if (!activeNav || activeNav.token !== token) return
  const nav = activeNav
  activeNav = null
  nav.cleanup?.()
  nav.resolve(result)
}

// Freeze any in-flight programmatic scroll at the current scroll
// position, then let the user's own input (which follows this handler)
// take over natively. Scroll-linked animations are pure functions of
// scrollY, so the page is always in a coherent state after an interrupt.
function interruptActiveNav() {
  if (!activeNav) return
  const y = window.scrollY || 0
  cancelActiveNav('user-interrupt')
  if (lenis) {
    lenis.scrollTo(y, { immediate: true, force: true })
  } else {
    window.scrollTo({ top: y, behavior: 'auto' })
  }
}

function watchForInterrupt(token) {
  const onInput = () => {
    if (activeNav && activeNav.token === token) interruptActiveNav()
  }
  const onKey = (e) => {
    if (e.repeat || !SCROLL_KEYS.has(e.key)) return
    onInput()
  }
  window.addEventListener('wheel', onInput, { passive: true, capture: true })
  window.addEventListener('touchstart', onInput, { passive: true, capture: true })
  window.addEventListener('pointerdown', onInput, { passive: true, capture: true })
  window.addEventListener('keydown', onKey, { capture: true })
  return () => {
    window.removeEventListener('wheel', onInput, { capture: true })
    window.removeEventListener('touchstart', onInput, { capture: true })
    window.removeEventListener('pointerdown', onInput, { capture: true })
    window.removeEventListener('keydown', onKey, { capture: true })
  }
}

const clampY = (y) =>
  Math.max(0, Math.min(y, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)))

function docTop(el) {
  return el.getBoundingClientRect().top + (window.scrollY || 0)
}

// Resolve any supported target (selector string, element, scroll px, 0)
// to a destination scroll position. Priority: fixed footer -> bottom,
// morph-registered seam landing (exact seam-end geometry from the
// stage), morph anchors -> their document top, otherwise the element
// top offset for the fixed header.
function resolveDestination(target) {
  if (typeof target === 'number' && Number.isFinite(target)) {
    return { y: clampY(target), id: target === 0 ? 'top' : null }
  }
  const el =
    typeof target === 'string'
      ? document.querySelector(target)
      : target && target.nodeType === 1
        ? target
        : null
  if (!el) return null
  const id = el.id || null
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  let y
  if (window.getComputedStyle(el).position === 'fixed') {
    y = maxScroll
  } else {
    const entry = id ? getMorphEntry(id) : null
    if (entry && Number.isFinite(entry.landing)) {
      y = entry.landing
    } else if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-morph-anchor')) {
      y = docTop(el)
    } else {
      y = docTop(el) - 72
    }
  }
  return { y: clampY(y), id }
}

function setHash(id) {
  if (!id) return
  const target = `#${id}`
  if (window.location.hash === target) return
  window.history.pushState(null, '', target)
}

// Default duration grows with distance so long traversals (menu ->
// contact, back to top) stay perceptible seam by seam instead of
// whipping past every morph in a fixed 1.35 s.
function defaultDuration(distance) {
  const H = window.innerHeight || 1
  return Math.min(3.6, Math.max(1.1, 0.9 + (distance / H) * 0.28))
}

/**
 * Centralized navigation controller. Programmatic jumps ("View Selected Work",
 * Menu links, Header logo, Footer links, hash URLs) teleport instantaneously
 * with ZERO intermediate SDF morph frames:
 *   1. Suppresses CleanMorphStage via scrollState.teleporting + teleportGen
 *   2. Cancels in-flight velocity and snaps Lenis + window + scrollState
 *   3. Dispatches 'portfolio:teleport' so CleanMorphStage forces rest state
 *   4. Synchronizes ScrollTrigger immediately at the destination progress
 *   5. Re-arms on the next settled animation frame (or first user input)
 *
 * Pass `{ immediate: false }` only if an animated smooth scroll is explicitly needed.
 * @returns Promise<{completed:boolean, cancelled?:boolean, reason?:string}>
 */
export function navigateTo(target, options = {}) {
  const dest = resolveDestination(target)
  if (!dest) return Promise.resolve({ completed: false, cancelled: true, reason: 'not-found' })

  const immediate = options.immediate !== false || prefersReduced()

  if (
    !immediate &&
    activeNav &&
    activeNav.promise &&
    Math.abs(dest.y - activeNav.destY) < 2
  ) {
    return activeNav.promise
  }

  cancelActiveNav('superseded')
  const token = ++navToken

  if (options.hashId !== undefined) {
    if (options.hashId) setHash(options.hashId)
  } else if (options.updateHash !== false) {
    setHash(dest.id)
  }

  const y = dest.y
  const limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

  const promise = new Promise((resolve) => {
    if (immediate) {
      const gen = beginTeleport()
      if (lenis) {
        // force: jump even while scroll is locked (menu/preloader).
        lenis.scrollTo(y, { immediate: true, force: true })
      }
      window.scrollTo({ top: y, behavior: 'instant' })
      scrollState.scroll = y
      scrollState.limit = limit
      scrollState.progress = limit > 0 ? y / limit : 0
      window.dispatchEvent(new CustomEvent('portfolio:teleport', { detail: { y, gen } }))
      ScrollTrigger.update()

      // Release suppression cleanly after one settled paint frame (or on the
      // very first user-initiated scroll input), keeping zero jump on resume.
      let released = false
      const release = () => {
        if (released) return
        released = true
        window.removeEventListener('wheel', release, { capture: true })
        window.removeEventListener('touchmove', release, { capture: true })
        window.removeEventListener('keydown', onKeyRelease, { capture: true })
        endTeleport(gen, y, limit)
      }
      const onKeyRelease = (e) => {
        if (SCROLL_KEYS.has(e.key)) release()
      }
      window.addEventListener('wheel', release, { passive: true, capture: true })
      window.addEventListener('touchmove', release, { passive: true, capture: true })
      window.addEventListener('keydown', onKeyRelease, { capture: true })
      requestAnimationFrame(() => requestAnimationFrame(release))

      options.onComplete?.()
      resolve({ completed: true })
      return
    }

    const duration = options.duration ?? defaultDuration(Math.abs(y - (window.scrollY || 0)))
    let cleanup = watchForInterrupt(token)
    let timer = 0
    activeNav = {
      token,
      destY: y,
      promise: null,
      resolve,
      cleanup: () => {
        cleanup?.()
        cleanup = null
        if (timer) window.clearTimeout(timer)
      },
    }

    if (lenis) {
      lenis.scrollTo(y, {
        offset: 0,
        duration,
        easing: (t) => 1 - Math.pow(1 - t, 4),
        onComplete: () => {
          if (!activeNav || activeNav.token !== token) return
          options.onComplete?.()
          settleActiveNav(token, { completed: true })
        },
      })
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' })
      timer = window.setTimeout(() => {
        options.onComplete?.()
        settleActiveNav(token, { completed: true })
      }, duration * 1000)
    }
  })
  if (activeNav && activeNav.token === token) activeNav.promise = promise
  return promise
}

export const scrollToSection = navigateTo

/** Back-to-top / header logo: scroll to 0 and restore the top hash. */
export function navigateToTop(options = {}) {
  return navigateTo(0, { hashId: 'top', ...options })
}

// Legacy aliases — all kept on the centralized controller.
export function scrollTo(target, options = {}) {
  return navigateTo(target, options)
}

export function scrollToTop() {
  return navigateToTop()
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
  cancelActiveNav('destroyed')
  teardownLenis()
  teardownNative()
  if (reducedMq && reducedHandler) {
    reducedMq.removeEventListener('change', reducedHandler)
    reducedMq = null
    reducedHandler = null
  }
  initialized = false
}

if (import.meta.hot) {
  import.meta.hot.dispose(destroyLenis)
}
