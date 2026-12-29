import { useEffect, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateToTop } from '@/lib/lenis'
import { scrollState } from '@/lib/scroll-state'
import { profile } from '@/lib/data'

export default function Header({ onMenu, menuOpen = false }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let last = false
    const tick = () => {
      const y = scrollState.limit > 1 ? scrollState.scroll : window.scrollY || 0
      const next = y > 24
      if (next !== last) {
        last = next
        setScrolled(next)
      }
    }
    tick()
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[90] border-b transition-[background-color,border-color,opacity] duration-300 ${
        menuOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
      } ${scrolled ? 'border-line bg-bg' : 'border-transparent bg-transparent'}`}
    >
      <div className="shell flex h-[72px] items-center justify-between md:h-20">
        <button
          type="button"
          onClick={() => navigateToTop()}
          className="link-line display text-lg tracking-tight text-fg md:text-xl"
          aria-label={`${profile.name} — back to top`}
        >
          chethan©
        </button>

        <div className="flex items-center gap-5 md:gap-8">
          <button
            type="button"
            onClick={onMenu}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="group flex items-center gap-3 py-2 text-fg"
          >
            <span className="mono transition-colors duration-300 group-hover:text-muted">Menu</span>
            <span aria-hidden="true" className="relative block h-3 w-5">
              <span className="absolute left-0 top-0 h-px w-5 bg-current transition-transform duration-300 group-hover:translate-x-1" />
              <span className="absolute bottom-0 left-0 h-px w-5 origin-left scale-x-[0.6] bg-current transition-transform duration-300 group-hover:scale-x-100" />
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
