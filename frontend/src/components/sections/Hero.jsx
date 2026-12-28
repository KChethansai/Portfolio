import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { profile } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { DUR_LINE, EASE } from '@/lib/motion'

// One true sentence (11 words), from the existing summary — nothing invented.
const LINES = ['I build full-stack apps', 'and ML tools —', 'from idea to deployment.']

export default function Hero() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-line-inner]',
        { yPercent: 115 },
        { yPercent: 0, duration: DUR_LINE, stagger: 0.1, ease: EASE, delay: 0.15 },
      )
      gsap.fromTo(
        '[data-hero-fade]',
        { y: 18, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.7, ease: EASE, stagger: 0.08, delay: 0.35 },
      )
    }, root)
    return () => ctx.revert()
  }, [reduced])

  const go = (e, href) => {
    e.preventDefault()
    scrollTo(href)
  }

  return (
    <section id="top" ref={rootRef} aria-labelledby="hero-heading" className="relative">
      <div className="shell flex min-h-[100svh] flex-col justify-center pt-24 pb-10 md:pt-28">
        <div>
          <div data-hero-morph-src className="inline-block max-w-full">
            <h1 id="hero-heading" className="display t-display max-w-[19ch]">
              {LINES.map((line) => (
                <span key={line} className="lm">
                  <span data-line-inner className="li">
                    {line}
                  </span>
                </span>
              ))}
            </h1>
          </div>

          <div data-hero-fade data-hero-ctas className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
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
    </section>
  )
}
