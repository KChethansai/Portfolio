import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { profile } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { DUR_LINE, EASE } from '@/lib/motion'
import {
  EASE_MORPH,
  MORPH_COLORS,
  createMorphDriver,
  lerp,
  lerpColor,
  observeSurface,
  segProgress,
  setRectBox,
} from '@/lib/morph-surface'

// One true sentence (11 words), from the existing summary — nothing invented.
const LINES = ['I build full-stack apps', 'and ML tools —', 'from idea to deployment.']

export default function Hero() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)
  const blockRef = useRef(null)
  const contentRef = useRef(null)
  const ctasRef = useRef(null)
  const svgRef = useRef(null)
  const rectRef = useRef(null)

  // Mount entrance (transform + opacity only).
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

  // Morph 1 (first half): real Hero headline block condenses into a soft
  // dark material capsule as it leaves the viewport, handing weight cleanly
  // toward the About panel below. Zero white blocks, zero detached overlays.
  useEffect(() => {
    const root = rootRef.current
    const block = blockRef.current
    const content = contentRef.current
    const ctas = ctasRef.current
    const svg = svgRef.current
    const rect = rectRef.current
    if (!root || !block || !content || !svg || !rect || reduced) return

    const ease = gsap.parseEase(EASE_MORPH)
    let w = block.offsetWidth || 1
    let h = block.offsetHeight || 1
    let lastP = 0
    const mm = gsap.matchMedia()

    const paint = (p, isDesktop) => {
      lastP = p
      // Tight overlap: text softens out cleanly before the capsule finishes forming.
      const textOut = segProgress(p, [0.02, 0.42], ease)
      const textOp = 1 - textOut
      content.style.opacity = textOp < 0.004 ? '0' : textOp.toFixed(3)
      content.style.transform = textOut > 0.002 ? `translate3d(0, ${(-14 * textOut).toFixed(2)}px, 0)` : ''
      if (ctas) {
        const ctasOut = segProgress(p, [0.0, 0.34], ease)
        const ctasOp = 1 - ctasOut
        ctas.style.opacity = ctasOp < 0.004 ? '0' : ctasOp.toFixed(3)
        ctas.style.transform = ctasOut > 0.002 ? `translate3d(0, ${(10 * ctasOut).toFixed(2)}px, 0)` : ''
      }

      // Surface materializes gently in --surface (#1A1A1A) as it gathers into a pill.
      const formT = segProgress(p, [0.08, 0.88], ease)
      const fadeIn = segProgress(p, [0.06, 0.3], ease)

      const capW = isDesktop ? Math.min(260, Math.round(w * 0.3)) : Math.min(200, Math.round(w * 0.62))
      const capH = isDesktop ? 56 : 44
      const cw = lerp(w - 1, capW, formT)
      const ch = lerp(h - 1, capH, formT)
      const cx = lerp(0.5, (w - cw) / 2, formT)
      const shiftY = isDesktop ? 44 : 18
      const cy = lerp(0.5, h - ch + shiftY, formT)
      const r = lerp(0, capH / 2, formT)

      const fill = lerpColor(MORPH_COLORS.surface, MORPH_COLORS.surface2, formT)
      const stroke = lerpColor(MORPH_COLORS.line, MORPH_COLORS.lineStrong, formT)
      setRectBox(rect, cx, cy, cw, ch, r, fill, fadeIn, stroke, fadeIn)
    }

    const stopObserve = observeSurface(block, svg, (nw, nh) => {
      w = nw
      h = nh
      paint(lastP, window.innerWidth >= 1024)
    })

    const bind = (isDesktop) => {
      const driver = createMorphDriver(
        {
          trigger: root,
          start: 'top top',
          end: isDesktop ? 'bottom 28%' : 'bottom 22%',
        },
        (p) => paint(p, isDesktop),
      )
      return () => driver.destroy()
    }

    mm.add('(min-width: 1024px)', () => bind(true))
    mm.add('(max-width: 1023.5px)', () => bind(false))

    return () => {
      mm.revert()
      stopObserve()
      content.style.opacity = ''
      content.style.transform = ''
      if (ctas) {
        ctas.style.opacity = ''
        ctas.style.transform = ''
      }
    }
  }, [reduced])

  const go = (e, href) => {
    e.preventDefault()
    scrollTo(href)
  }

  return (
    <section id="top" ref={rootRef} aria-labelledby="hero-heading" className="relative">
      <div className="shell flex min-h-[100svh] flex-col justify-center pt-24 pb-10 md:pt-28">
        <div>
          <div ref={blockRef} data-hero-morph-src className="relative inline-block max-w-full">
            {!reduced && (
              <svg
                ref={svgRef}
                aria-hidden="true"
                className="morph-svg-bg"
                fill="none"
              >
                <rect ref={rectRef} strokeWidth="1" fillOpacity="0" strokeOpacity="0" />
              </svg>
            )}
            <div ref={contentRef} className="morph-svg-content">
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
          </div>

          <div ref={ctasRef} data-hero-fade data-hero-ctas className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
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
