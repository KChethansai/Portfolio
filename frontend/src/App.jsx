import { useCallback, useEffect, useState } from 'react'
import { ScrollTrigger } from '@/lib/gsap'
import { navigateTo } from '@/lib/lenis'
import Header from '@/components/shell/Header'
import Menu from '@/components/shell/Menu'
import Preloader from '@/components/shell/Preloader'
import CleanMorphStage from '@/components/morph/CleanMorphStage'
import Hero from '@/components/sections/Hero'
import Marquee from '@/components/effects/Marquee'
import About from '@/components/sections/About'
import Experience from '@/components/sections/Experience'
import Projects from '@/components/sections/Projects'
import Skills from '@/components/sections/Skills'
import Certificates from '@/components/sections/Certificates'
import Contact from '@/components/sections/Contact'

const DESKTOP_MORPH_MQ = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'

let webgl2Cache = null

function hasWebGL2() {
  if (typeof window === 'undefined') return false
  if (webgl2Cache !== null) return webgl2Cache
  try {
    const cv = document.createElement('canvas')
    webgl2Cache = Boolean(cv.getContext('webgl2'))
  } catch {
    webgl2Cache = false
  }
  return webgl2Cache
}

function useDesktopMorph() {
  const [eligible, setEligible] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MORPH_MQ).matches && hasWebGL2() : false,
  )
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MORPH_MQ)
    const onChange = () => {
      setEligible(mq.matches && hasWebGL2())
      // Leaving desktop-morph eligibility resets a previous context
      // loss so returning to desktop retries WebGL2 cleanly.
      if (!mq.matches) setLost(false)
    }
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const onFallback = useCallback(() => setLost(true), [])
  return { active: eligible && !lost, onFallback }
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { active: morphActive, onFallback } = useDesktopMorph()

  // Layout switches (morph <-> static fallback) change document height
  // drastically and remount Hero/About; refresh ScrollTrigger after
  // paint so no stale triggers or measurements survive the switch.
  useEffect(() => {
    let raf = 0
    let raf2 = 0
    raf = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => ScrollTrigger.refresh())
    })
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(raf2)
    }
  }, [morphActive])

  return (
    <>
      <Preloader />
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          navigateTo(0, { updateHash: false })
          document.getElementById('main-content')?.focus({ preventScroll: true })
        }}
      >
        Skip to content
      </a>

      <Header onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* Opaque page layer above the fixed footer; its bottom margin (desktop)
          is the space the footer is uncovered into. See index.css. */}
      <div className="has-footer-reveal relative z-10 bg-bg shadow-[0_-1px_0_0_#2A2A2A]">
        <main id="main-content" tabIndex={-1} className="relative bg-bg text-fg outline-none">
          {morphActive ? (
            <CleanMorphStage onFallback={onFallback} />
          ) : (
            <>
              <Hero />
              <About />
            </>
          )}
          <Projects morphLead={morphActive} />
          <Experience />
          <Skills />
          <Certificates />
          <Marquee />
        </main>
      </div>

      <Contact />
    </>
  )
}
