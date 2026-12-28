import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { facts } from '@/lib/data'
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

// 32 words, every fact already in data.js — nothing invented.
const STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

export default function About() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const textRef = useRef(null)
  const svgRef = useRef(null)
  const outerRectRef = useRef(null)
  const bandRefs = useRef([null, null, null])

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      revealLines(root)
      revealFades(root)
    }, root)
    return () => ctx.revert()
  }, [reduced])

  // Real About statement panel morph:
  //   Enter (Morph 1 settle): soft dark capsule -> rounded panel -> sharp #1A1A1A panel
  //   Dwell: completely still & fully readable while in view
  //   Exit (Morph 2 start): sharp panel parts smoothly into 3 soft dark horizontal bars
  useEffect(() => {
    const panel = panelRef.current
    const text = textRef.current
    const svg = svgRef.current
    const outer = outerRectRef.current
    const bands = bandRefs.current.slice()
    if (!panel || !text || !svg || !outer || bands.some((b) => !b) || reduced) return

    const ease = gsap.parseEase(EASE_MORPH)
    let w = panel.offsetWidth || 1
    let h = panel.offsetHeight || 1
    let pEnter = 0
    let pExit = 0
    const mm = gsap.matchMedia()

    const paint = (isDesktop) => {
      const openT = segProgress(pEnter, [0.0, 0.92], ease)
      const splitT = segProgress(pExit, [0.1, 0.96], ease)

      // Tight text overlap: arrives while the capsule is half-open; leaves
      // gently just before the three horizontal bars separate.
      const textIn = segProgress(pEnter, [0.24, 0.72], ease)
      const textOut = segProgress(pExit, [0.0, 0.3], ease)
      const textOp = textIn * (1 - textOut)
      const textY = (1 - textIn) * 12 - textOut * 10
      text.style.opacity = textOp < 0.004 ? '0' : textOp.toFixed(3)
      text.style.transform = Math.abs(textY) > 0.05 ? `translate3d(0, ${textY.toFixed(2)}px, 0)` : ''

      // Enter state (capsule -> exact panel box).
      if (splitT < 0.002) {
        const capW = isDesktop ? Math.min(260, Math.round(w * 0.3)) : Math.round(w * 0.72)
        const capH = isDesktop ? 56 : 52
        const cw = lerp(capW, w - 1, openT)
        const ch = lerp(capH, h - 1, openT)
        const cx = lerp((w - capW) / 2, 0.5, openT)
        const cy = lerp(0.5, 0.5, openT) + lerp(isDesktop ? -16 : -10, 0, openT)
        const r = lerp(capH / 2, 0, openT)
        const fill = lerpColor(MORPH_COLORS.surface2, MORPH_COLORS.surface, openT)
        const stroke = lerpColor(MORPH_COLORS.lineStrong, MORPH_COLORS.line, openT)

        outer.style.visibility = 'visible'
        bands.forEach((b) => {
          b.style.visibility = 'hidden'
        })
        setRectBox(outer, cx, cy, cw, ch, r, fill, 1, stroke, 1)
        return
      }

      // Exit state (exact panel -> 3 sleek dark horizontal bars).
      // Hand off cleanly from single outer rect to 3 seamless slices first,
      // then part and round them into horizontal bars.
      const bandFade = segProgress(splitT, [0.0, 0.14], ease)
      outer.style.visibility = bandFade >= 0.99 ? 'hidden' : 'visible'
      setRectBox(outer, 0.5, 0.5, w - 1, h - 1, 0, MORPH_COLORS.surface, 1, MORPH_COLORS.line, 1 - bandFade)

      const sliceH = (h - 1) / 3
      const barW = isDesktop ? Math.min(640, Math.round(w * 0.58)) : Math.round(w * 0.78)
      const barH = isDesktop ? 28 : 22
      const barGap = isDesktop ? 16 : 12
      const totalBarsH = barH * 3 + barGap * 2
      const barsTop = (h - totalBarsH) / 2 + lerp(0, isDesktop ? 18 : 10, splitT)

      const fill = lerpColor(MORPH_COLORS.surface, MORPH_COLORS.surface2, splitT)
      const stroke = lerpColor(MORPH_COLORS.line, MORPH_COLORS.lineStrong, splitT)
      const rx = lerp(0, barH / 2, splitT)

      for (let i = 0; i < 3; i++) {
        const b = bands[i]
        b.style.visibility = 'visible'
        const srcY = 0.5 + i * sliceH
        const dstY = barsTop + i * (barH + barGap)
        const bw = lerp(w - 1, barW, splitT)
        const bh = lerp(sliceH, barH, splitT)
        const bx = lerp(0.5, (w - barW) / 2, splitT)
        const by = lerp(srcY, dstY, splitT)
        setRectBox(b, bx, by, bw, bh, rx, fill, 1, stroke, bandFade)
      }
    }

    const stopObserve = observeSurface(panel, svg, (nw, nh) => {
      w = nw
      h = nh
      paint(window.innerWidth >= 1024)
    })

    const bind = (isDesktop) => {
      const enterDriver = createMorphDriver(
        {
          trigger: panel,
          start: isDesktop ? 'top 98%' : 'top 96%',
          end: isDesktop ? 'top 52%' : 'top 60%',
        },
        (p) => {
          pEnter = p
          paint(isDesktop)
        },
      )
      const exitDriver = createMorphDriver(
        {
          trigger: panel,
          start: isDesktop ? 'top 8%' : 'top 10%',
          end: isDesktop ? 'bottom -10%' : 'bottom -6%',
        },
        (p) => {
          pExit = p
          paint(isDesktop)
        },
      )
      return () => {
        enterDriver.destroy()
        exitDriver.destroy()
      }
    }

    mm.add('(min-width: 1024px)', () => bind(true))
    mm.add('(max-width: 1023.5px)', () => bind(false))

    return () => {
      mm.revert()
      stopObserve()
      text.style.opacity = ''
      text.style.transform = ''
    }
  }, [reduced])

  return (
    <section id="about" ref={rootRef} aria-labelledby="about-title" className="border-t border-line">
      <div className="shell section">
        <SectionHeading id="about-title" lines={['About']} />

        {/* Real About statement panel: its component-local SVG surface IS its
            background & border (zero hand-off flash, zero edge mismatch). */}
        <div
          id="about-statement-panel"
          ref={panelRef}
          data-about-morph-target
          className={`mt-12 p-6 sm:p-8 lg:mt-16 lg:p-12 ${
            reduced ? 'border border-line bg-surface' : 'has-morph-svg'
          }`}
        >
          {!reduced && (
            <svg ref={svgRef} aria-hidden="true" className="morph-svg-bg" fill="none">
              <rect ref={outerRectRef} strokeWidth="1" />
              {[0, 1, 2].map((i) => (
                <rect
                  key={i}
                  ref={(el) => {
                    bandRefs.current[i] = el
                  }}
                  strokeWidth="1"
                  style={{ visibility: 'hidden' }}
                />
              ))}
            </svg>
          )}
          <p
            ref={textRef}
            data-about-statement-text
            className="morph-svg-content display max-w-[32ch] text-[clamp(1.55rem,3vw,2.65rem)] leading-[1.2] tracking-[-0.02em] text-fg"
          >
            {STATEMENT}
          </p>
        </div>

        <dl data-fade className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="border-t border-line py-4">
              <dt className="mono text-muted">{fact.label}</dt>
              <dd className="mt-2">
                <p className="text-base text-fg">{fact.value}</p>
                {fact.meta && <p className="mono mt-1 text-muted">{fact.meta}</p>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
