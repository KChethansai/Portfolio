import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateTo } from '@/lib/lenis'
import { profile } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { DUR_FADE, DUR_LINE, EASE } from '@/lib/motion'
import ScrollCue from '@/components/fx/ScrollCue'

// The name only — two lines, broken between words.
const LINES = ['Chethan Sai', 'Kakunuri']

export default function Hero() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      // Both finish within 300 ms of trigger: lines 0.02 + 0.04 stagger + 0.22,
      // fade 0.28. The preloader does not also animate these in static mode.
      gsap.fromTo(
        '[data-line-inner]',
        { yPercent: 115 },
        { yPercent: 0, duration: DUR_LINE, stagger: 0.04, ease: EASE, delay: 0.02 },
      )
      gsap.fromTo(
        '[data-hero-fade]',
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: DUR_FADE, ease: EASE },
      )
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const go = (e, href) => {
    e.preventDefault()
    navigateTo(href)
  }

  return (
    <section id="top" ref={rootRef} aria-labelledby="hero-heading" className="relative">
      <div className="shell flex min-h-[100svh] flex-col justify-center pt-24 pb-10 md:pt-28">
        <div>
          <h1 id="hero-heading" aria-label="Chethan Sai Kakunuri" className="display t-display max-w-[11ch]">
            {LINES.map((line) => (
              <span key={line} className="lm">
                <span data-line-inner className="li">
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
            <a
              href="#projects"
              onClick={(e) => go(e, '#projects')}
              className="group inline-flex items-center gap-3 bg-fg px-5 py-3 text-sm font-medium text-bg transition-colors duration-300 hover:bg-surface-2 hover:text-fg md:px-6"
            >
              View selected work
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">
                ↓
              </span>
            </a>
            <a
              href={profile.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 border border-line-strong px-5 py-3 text-sm text-fg transition-colors duration-300 hover:border-fg md:px-6"
            >
              Résumé
              <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                ↗
              </span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
      <ScrollCue className="absolute bottom-5 left-1/2 -translate-x-1/2" />
    </section>
  )
}
