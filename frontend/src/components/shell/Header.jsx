import { useEffect, useState } from 'react'
import { scrollToTop } from '@/lib/lenis'

export default function Header({ onMenu, menuOpen = false }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setScrolled(window.scrollY > 24)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[90] border-b transition-[background-color,border-color,opacity] duration-300 ${
        menuOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
      } ${scrolled ? 'border-line bg-background' : 'border-transparent bg-transparent'}`}
    >
      <div className="shell flex h-[72px] items-center justify-between md:h-20">
        <button
          type="button"
          onClick={scrollToTop}
          className="font-display text-lg tracking-tight text-ink transition-colors duration-300 hover:text-acid md:text-xl"
          aria-label="Chethan Sai Kakunuri — back to top"
        >
          chethan©
        </button>

        <div className="flex items-center gap-5 md:gap-8">
          <span className="mono hidden text-ink-dim md:block">Hyderabad, IN</span>
          <button
            type="button"
            onClick={onMenu}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="group flex items-center gap-3 py-2"
          >
            <span className="mono text-ink transition-colors duration-300 group-hover:text-acid">
              Menu
            </span>
            <span aria-hidden="true" className="relative block h-3 w-5">
              <span className="absolute left-0 top-0 h-px w-5 bg-current transition-transform duration-300 group-hover:translate-x-1" />
              <span className="absolute bottom-0 left-0 h-px w-3 bg-current transition-all duration-300 group-hover:w-5" />
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
