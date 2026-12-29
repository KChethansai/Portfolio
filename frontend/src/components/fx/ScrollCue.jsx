import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateTo } from '@/lib/lenis'
import { scrollState } from '@/lib/scroll-state'

const PRELOADER_KEY = 'portfolio_preloader_done'

function preloaderDone() {
  try {
    if (window.sessionStorage.getItem(PRELOADER_KEY) === '1') return true
  } catch {
    // Storage unavailable: fall through to the DOM check below.
  }
  return !document.querySelector('[aria-label="Building portfolio"]')
}

/**
 * "Scroll down" cue for the hero. Appears only after the preloader finishes,
 * fades out after 40 px of scrolling and returns at the top. Driven by the
 * shared GSAP ticker + preloader event (no setInterval or extra scroll listener).
 */
export default function ScrollCue({ className = '' }) {
  const [ready, setReady] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const btnRef = useRef(null)
  const visible = ready && !scrolled

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || preloaderDone()) {
      setReady(true)
      return
    }
    const onDone = () => setReady(true)
    const cap = window.setTimeout(onDone, 6000)
    window.addEventListener('portfolio:preloader-done', onDone, { once: true })
    return () => {
      window.removeEventListener('portfolio:preloader-done', onDone)
      window.clearTimeout(cap)
    }
  }, [])

  useEffect(() => {
    let last = false
    const tick = () => {
      const y = scrollState.limit > 1 ? scrollState.scroll : window.scrollY || 0
      const past = y > 40
      if (past !== last) {
        last = past
        setScrolled(past)
      }
    }
    tick()
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  useEffect(() => {
    const el = btnRef.current
    if (el) el.toggleAttribute('inert', !visible)
  }, [visible])

  return (
    <button
      ref={btnRef}
      type="button"
      data-scroll-cue
      data-cue-visible={visible}
      aria-label="Scroll down to the About section"
      onClick={() => navigateTo('#about')}
      className={`group flex flex-col items-center gap-1.5 px-3 py-2 text-muted transition-opacity duration-300 ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'} ${className}`}
    >
      <span className="mono">Scroll down</span>
      <svg
        aria-hidden="true"
        className="scroll-cue-chevron h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 10l7 7 7-7" />
      </svg>
    </button>
  )
}
