import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { facts, profile } from '@/lib/data'
import { DUR_LINE, EASE, SCRUB_SMOOTH } from '@/lib/motion'
import {
  EASE_MORPH,
  MORPH_COLORS,
  lerp,
  lerpColor,
  segProgress,
  setRectBox,
} from '@/lib/morph-surface'

// Exact copy shared with Hero.jsx / About.jsx — zero invented text.
const LINES = ['I build full-stack apps', 'and ML tools —', 'from idea to deployment.']
const STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

/**
 * Desktop single-surface Hero -> About morph.
 *
 * Pins briefly (< 1 viewport: +=85%) so the Hero headline block and About
 * statement panel occupy the EXACT same spot on screen. ONE container and
 * ONE local SVG surface morph continuously from Hero block dimensions ->
 * subtle rounded dark material -> exact About panel dimensions. Text
 * crossfades inside it with tight overlap (never empty, never stretched).
 *
 * After the pin releases, that exact same surface splits cleanly into
 * 3 dark horizontal bars as it leaves the viewport (Morph 2 start).
 */
export default function HeroAboutMorph() {
  const wrapRef = useRef(null)
  const pinRef = useRef(null)
  const aboutAnchorRef = useRef(null)
  const surfaceRef = useRef(null)
  const svgRef = useRef(null)
  const outerRef = useRef(null)
  const bandRefs = useRef([null, null, null])
  const heroLayerRef = useRef(null)
  const ctasRef = useRef(null)
  const aboutLayerRef = useRef(null)
  const aboutHeadRef = useRef(null)
  const factsRef = useRef(null)

  // Initial Hero mount entrance (transform + opacity only).
  useEffect(() => {
    const pin = pinRef.current
    if (!pin) return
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
    }, pin)
    return () => ctx.revert()
  }, [])

  // Single-surface pinned morph (Hero -> About) + post-pin exit (About -> 3 bars).
  useEffect(() => {
    const wrap = wrapRef.current
    const pin = pinRef.current
    const aboutAnchor = aboutAnchorRef.current
    const surface = surfaceRef.current
    const svg = svgRef.current
    const outer = outerRef.current
    const bands = bandRefs.current.slice()
    const heroLayer = heroLayerRef.current
    const ctas = ctasRef.current
    const aboutLayer = aboutLayerRef.current
    const aboutHead = aboutHeadRef.current
    const factsEl = factsRef.current

    if (
      !wrap ||
      !pin ||
      !aboutAnchor ||
      !surface ||
      !svg ||
      !outer ||
      bands.some((b) => !b) ||
      !heroLayer ||
      !ctas ||
      !aboutLayer ||
      !aboutHead ||
      !factsEl
    ) {
      return
    }

    const ease = gsap.parseEase(EASE_MORPH)
    let boxW = 1
    let boxH = 1
    let heroW = 1
    let heroH = 1
    let pMorph = 0
    let pExit = 0

    const measure = () => {
      const vh = window.innerHeight || 800
      // Anchor #about at the exact end of the +=85% pin (+72px header offset
      // subtracted by lenis scrollTo), so menu jumps land on pMorph === 1.
      aboutAnchor.style.top = `${Math.round(vh * 0.85) + 72}px`

      // Measure the full surface box (About panel resting size) un-transformed.
      boxW = surface.offsetWidth || 1
      boxH = surface.offsetHeight || 1
      svg.setAttribute('viewBox', `0 0 ${boxW} ${boxH}`)

      // Measure natural Hero headline dimensions (including container padding)
      // inside the exact same surface box so the outline frames it symmetrically.
      const prevTransform = heroLayer.style.transform
      heroLayer.style.transform = ''
      const hEl = heroLayer.querySelector('h1')
      const padX = parseFloat(getComputedStyle(surface).paddingLeft) * 2 || 96
      const padY = parseFloat(getComputedStyle(surface).paddingTop) * 2 || 96
      heroW = Math.min(boxW - 1, Math.max(240, (hEl?.offsetWidth || boxW * 0.72) + padX))
      heroH = Math.min(boxH - 1, Math.max(120, (hEl?.offsetHeight || boxH * 0.82) + padY))
      heroLayer.style.transform = prevTransform
    }

    const paint = () => {
      // Morph shape: Hero block (open at p=0) -> soft rounded dark breath -> exact About panel.
      const shapeT = segProgress(pMorph, [0.0, 0.88], ease)
      const splitT = segProgress(pExit, [0.08, 0.96], ease)

      // Smooth breathing curve during mid-morph so the single surface visibly
      // reshapes in place (width breathes gently inward, corners soften 0->24->0).
      const midPulse = Math.sin(shapeT * Math.PI)

      // Tight linear crossfade INSIDE the single surface — NEVER empty!
      // At p=0.34, heroOp ≈ 0.36 & aboutOp ≈ 0.36 (sum >= 0.72 on every frame).
      const heroOut = segProgress(pMorph, [0.06, 0.5])
      const heroOp = 1 - heroOut
      heroLayer.style.opacity = heroOp < 0.004 ? '0' : heroOp.toFixed(3)
      heroLayer.style.transform = heroOut > 0.002 ? `translate3d(0, ${(-10 * heroOut).toFixed(2)}px, 0)` : ''
      heroLayer.style.pointerEvents = heroOp > 0.2 ? '' : 'none'

      const ctasOut = segProgress(pMorph, [0.0, 0.3])
      const ctasOp = 1 - ctasOut
      ctas.style.opacity = ctasOp < 0.004 ? '0' : ctasOp.toFixed(3)
      ctas.style.transform = ctasOut > 0.002 ? `translate3d(0, ${(10 * ctasOut).toFixed(2)}px, 0)` : ''
      ctas.style.pointerEvents = ctasOp > 0.2 ? '' : 'none'

      const aboutIn = segProgress(pMorph, [0.18, 0.62])
      const aboutOut = segProgress(pExit, [0.0, 0.3], ease)
      const aboutOp = aboutIn * (1 - aboutOut)
      const aboutY = (1 - aboutIn) * 10 - aboutOut * 10
      aboutLayer.style.opacity = aboutOp < 0.004 ? '0' : aboutOp.toFixed(3)
      aboutLayer.style.transform = Math.abs(aboutY) > 0.05 ? `translate3d(0, ${aboutY.toFixed(2)}px, 0)` : ''
      aboutLayer.style.pointerEvents = aboutOp > 0.4 ? '' : 'none'

      // About heading arrives above the single surface; facts settle below it.
      const chromeIn = segProgress(pMorph, [0.46, 0.88], ease)
      aboutHead.style.opacity = chromeIn < 0.004 ? '0' : chromeIn.toFixed(3)
      aboutHead.style.transform = chromeIn < 0.998 ? `translate3d(0, ${((1 - chromeIn) * 14).toFixed(2)}px, 0)` : ''
      factsEl.style.opacity = chromeIn < 0.004 ? '0' : chromeIn.toFixed(3)
      factsEl.style.transform = chromeIn < 0.998 ? `translate3d(0, ${((1 - chromeIn) * 16).toFixed(2)}px, 0)` : ''

      // SINGLE SVG SURFACE (never a second copy!)
      if (splitT < 0.002) {
        const breathInsetX = midPulse * Math.min(48, boxW * 0.04)
        const breathInsetY = midPulse * 14
        const sw = lerp(heroW, boxW - 1, shapeT) - breathInsetX * 2
        const sh = lerp(heroH, boxH - 1, shapeT) - breathInsetY * 2
        const sx = lerp(0.5, 0.5, shapeT) + breathInsetX
        const sy = lerp((boxH - heroH) / 2, 0.5, shapeT) + breathInsetY
        const r = midPulse * 24

        // Surface gently rises from transparent (open Hero type) to solid #1A1A1A.
        const fillOp = segProgress(pMorph, [0.0, 0.22], ease)
        const strokeOp = segProgress(pMorph, [0.0, 0.26], ease)
        const fill = lerpColor(MORPH_COLORS.surface2, MORPH_COLORS.surface, Math.max(0, (shapeT - 0.35) / 0.65))
        const stroke = lerpColor(MORPH_COLORS.lineStrong, MORPH_COLORS.line, shapeT)

        outer.style.visibility = 'visible'
        bands.forEach((b) => {
          b.style.visibility = 'hidden'
        })
        setRectBox(outer, sx, sy, sw, sh, r, fill, fillOp, stroke, strokeOp)
        return
      }

      // Post-pin exit (Morph 2 start): THAT exact same single surface splits
      // seamlessly into 3 soft dark horizontal bars centered in the box.
      const bandFade = segProgress(splitT, [0.0, 0.14], ease)
      outer.style.visibility = bandFade >= 0.99 ? 'hidden' : 'visible'
      setRectBox(outer, 0.5, 0.5, boxW - 1, boxH - 1, 0, MORPH_COLORS.surface, 1, MORPH_COLORS.line, 1 - bandFade)

      const sliceH = (boxH - 1) / 3
      const barW = Math.min(640, Math.round(boxW * 0.58))
      const barH = 28
      const barGap = 16
      const totalBarsH = barH * 3 + barGap * 2
      const barsTop = (boxH - totalBarsH) / 2

      const fill = lerpColor(MORPH_COLORS.surface, MORPH_COLORS.surface2, splitT)
      const stroke = lerpColor(MORPH_COLORS.line, MORPH_COLORS.lineStrong, splitT)
      const rx = lerp(0, barH / 2, splitT)

      for (let i = 0; i < 3; i++) {
        const b = bands[i]
        b.style.visibility = 'visible'
        const srcY = 0.5 + i * sliceH
        const dstY = barsTop + i * (barH + barGap)
        const bw = lerp(boxW - 1, barW, splitT)
        const bh = lerp(sliceH, barH, splitT)
        const bx = lerp(0.5, (boxW - barW) / 2, splitT)
        const by = lerp(srcY, dstY, splitT)
        setRectBox(b, bx, by, bw, bh, rx, fill, 1, stroke, bandFade)
      }
    }

    measure()
    paint()

    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          measure()
          paint()
        })
      : null
    ro?.observe(surface)

    const pinState = { p: 0 }
    const pinTween = gsap.to(pinState, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: wrap,
        start: 'top top',
        end: '+=85%',
        pin,
        pinSpacing: true,
        scrub: SCRUB_SMOOTH,
        invalidateOnRefresh: true,
        onRefresh: () => {
          measure()
          paint()
        },
      },
      onUpdate: () => {
        pMorph = pinState.p
        paint()
      },
    })

    const exitState = { p: 0 }
    const exitTween = gsap.to(exitState, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: wrap,
        start: () => (pinTween.scrollTrigger ? pinTween.scrollTrigger.end + 80 : window.innerHeight * 0.95),
        end: () => (pinTween.scrollTrigger ? pinTween.scrollTrigger.end + window.innerHeight * 0.62 : window.innerHeight * 1.5),
        scrub: SCRUB_SMOOTH,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        pExit = exitState.p
        paint()
      },
    })

    // Sync immediately for mid-page reload or hash navigation.
    if (pinTween.scrollTrigger) {
      pinState.p = pinTween.scrollTrigger.progress
      pMorph = pinState.p
    }
    if (exitTween.scrollTrigger) {
      exitState.p = exitTween.scrollTrigger.progress
      pExit = exitState.p
    }
    paint()

    return () => {
      exitTween.scrollTrigger?.kill()
      exitTween.kill()
      pinTween.scrollTrigger?.kill()
      pinTween.kill()
      ro?.disconnect()
      ScrollTrigger.refresh()
    }
  }, [])

  const go = (e, href) => {
    e.preventDefault()
    scrollTo(href)
  }

  return (
    <div ref={wrapRef} className="relative">
      {/* Anchor positioned at the exact end of the +=85% pin (+72px offset). */}
      <div ref={aboutAnchorRef} id="about" aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />

      <div ref={pinRef} id="top" className="relative h-[100svh] w-full overflow-hidden">
        <div className="shell flex h-full flex-col justify-center pt-24 pb-8">
          {/* About heading fades gently above the single surface as it settles. */}
          <div ref={aboutHeadRef} className="mb-5 opacity-0" style={{ willChange: 'transform, opacity' }}>
            <h2 id="about-title" className="display t-h2">
              About
            </h2>
          </div>

          {/* ONE SINGLE SURFACE — holds Hero headline AND About statement in
              the exact same screen coordinates. Never travels, never duplicates. */}
          <div
            ref={surfaceRef}
            id="about-statement-panel"
            data-morph-hero-about
            className="has-morph-svg relative w-full p-7 lg:p-10"
          >
            <svg ref={svgRef} aria-hidden="true" className="morph-svg-bg" fill="none">
              <rect ref={outerRef} strokeWidth="1" />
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

            {/* Grid overlay stacks both text layers in the exact same cell
                without duplicating the surface or shifting height. */}
            <div className="morph-svg-content grid items-center">
              <section
                ref={heroLayerRef}
                aria-labelledby="hero-heading"
                className="col-start-1 row-start-1"
                style={{ willChange: 'transform, opacity' }}
              >
                <h1 id="hero-heading" className="display max-w-[20ch] text-[clamp(2.8rem,7.2vw,6.8rem)] leading-[0.98]">
                  {LINES.map((line) => (
                    <span key={line} className="lm">
                      <span data-line-inner className="li">
                        {line}
                      </span>
                    </span>
                  ))}
                </h1>
              </section>

              <section
                ref={aboutLayerRef}
                aria-labelledby="about-title"
                className="col-start-1 row-start-1 opacity-0"
                style={{ willChange: 'transform, opacity' }}
              >
                <p
                  data-about-statement-text
                  className="display max-w-[34ch] text-[clamp(1.45rem,2.6vw,2.35rem)] leading-[1.2] tracking-[-0.02em] text-fg"
                >
                  {STATEMENT}
                </p>
              </section>
            </div>
          </div>

          {/* Lower slot: Hero CTAs crossfade out, Facts grid settles in cleanly. */}
          <div className="relative mt-6 grid items-start">
            <div
              ref={ctasRef}
              data-hero-fade
              data-hero-ctas
              className="col-start-1 row-start-1 flex flex-wrap items-center gap-3 pl-7 lg:pl-10"
            >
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

            <dl
              ref={factsRef}
              className="col-start-1 row-start-1 grid gap-x-8 opacity-0 sm:grid-cols-2 lg:grid-cols-4"
              style={{ willChange: 'transform, opacity' }}
            >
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
        </div>
      </div>
    </div>
  )
}
