import { useState } from 'react'
import Header from '@/components/shell/Header'
import Menu from '@/components/shell/Menu'
import Hero from '@/components/sections/Hero'
import ScrollStrip from '@/components/effects/ScrollStrip'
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

      <main id="main-content" className="relative z-10 bg-paper text-ink">
        <Hero />
        <ScrollStrip />
        <About />
        <Projects />
        <Skills />
        <Certificates />
        <Experience />
      </main>

      <div className="relative z-10 bg-paper">
        <Contact />
      </div>
    </>
  )
}
