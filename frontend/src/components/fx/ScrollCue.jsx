import { useEffect, useRef, useState } from 'react'
import { navigateTo } from '@/lib/lenis'

const PRELOADER_KEY = 'portfolio_preloader_done'

function preloaderDone() {
  try {
    if (window.sessionStorage.getItem(PRELOADER_KEY) === '1') return true
  } catch {
    // Storage unavailable: fall through to the DOM check below.
  }
  // No preloader in the DOM (skipped / repeat visit / storage broken) also
  // counts as done — the preloader, when shown, mounts in the same commit
  // and stays until it marks itself done.
  return !document.querySelector('[aria-label="Building portfolio"]')
}

/**
 * "Scroll down" cue for the hero. Appears only after the preloader (and the
 * hero name handoff) finishes, fades out after 40 px of scrolling and
 * returns at the top. The chevron loop animates transform/opacity only;
 * reduced motion leaves it static (index.css). Click/Enter scroll to About.
 */
export default function ScrollCue({ className = '' }) {
  const [ready, setReady] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const btnRef = useRef(null)
  const visible = ready && !scrolled

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || preloaderDone()) {
      setReady(true)
    } else {
      const iv = window.setInterval(() => {
        if (preloaderDone()) {
          setReady(true)
          window.clearInterval(iv)
        }
      }, 120)
      const cap = window.setTimeout(() => {
        setReady(true)
        window.clearInterval(iv)
      }, 6000)
      return () => {
        window.clearInterval(iv)
        window.clearTimeout(cap)
      }
    }
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const past = (window.scrollY || 0) > 40
      setScrolled((prev) => (prev === past ? prev : past))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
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
