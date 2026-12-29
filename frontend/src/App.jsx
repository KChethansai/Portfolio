import { useCallback, useEffect, useState } from 'react'
import Header from '@/components/shell/Header'
import Menu from '@/components/shell/Menu'
import CleanMorphStage from '@/components/morph/CleanMorphStage'
import ProjectDetails from '@/components/morph/ProjectDetails'
import Hero from '@/components/sections/Hero'
import Marquee from '@/components/effects/Marquee'
import About from '@/components/sections/About'
import Experience from '@/components/sections/Experience'
import Projects from '@/components/sections/Projects'
import Skills from '@/components/sections/Skills'
import Certificates from '@/components/sections/Certificates'
import Contact from '@/components/sections/Contact'

const DESKTOP_MORPH_MQ = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'

function hasWebGL2() {
  if (typeof window === 'undefined') return false
  try {
    const cv = document.createElement('canvas')
    return Boolean(cv.getContext('webgl2'))
  } catch {
    return false
  }
}

function useDesktopMorph() {
  const [eligible, setEligible] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MORPH_MQ).matches && hasWebGL2() : false,
  )
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MORPH_MQ)
    const onChange = () => setEligible(mq.matches && hasWebGL2())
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

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <Header onMenu={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <Menu open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* Opaque page layer above the fixed footer; its bottom margin (desktop)
          is the space the footer is uncovered into. See index.css. */}
      <div className="has-footer-reveal relative z-10 bg-bg shadow-[0_-1px_0_0_#2A2A2A]">
        <main id="main-content" className="relative bg-bg text-fg">
          {morphActive ? (
            <>
              <CleanMorphStage onFallback={onFallback} />
              <ProjectDetails />
            </>
          ) : (
            <>
              <Hero />
              <About />
              <Projects />
            </>
          )}
          <Marquee />
          <Skills />
          <Certificates />
          <Experience />
        </main>
      </div>

      <Contact />
    </>
  )
}
