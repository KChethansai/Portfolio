import { useState } from 'react'
import Header from '@/components/shell/Header'
import Menu from '@/components/shell/Menu'
import MorphStage from '@/components/fx/MorphStage'
import Hero from '@/components/sections/Hero'
import Marquee from '@/components/effects/Marquee'
import About from '@/components/sections/About'
import Experience from '@/components/sections/Experience'
import Projects from '@/components/sections/Projects'
import Skills from '@/components/sections/Skills'
import Certificates from '@/components/sections/Certificates'
import Contact from '@/components/sections/Contact'

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)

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
        <MorphStage />
        <main id="main-content" className="relative bg-bg text-fg">
          <Hero />
          <About />
          <Marquee />
          <Projects />
          <Skills />
          <Certificates />
          <Experience />
        </main>
      </div>

      <Contact />
    </>
  )
}
