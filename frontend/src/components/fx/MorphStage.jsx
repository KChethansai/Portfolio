import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, MorphSVGPlugin } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import {
  EASE_MORPH,
  MORPH_TIMING,
  clamp01,
  lerp,
  lerpColor,
  roundedRectPath,
  segProgress,
} from '@/lib/motion'

const FG_HEX = '#F2F2F0'
const SURFACE_HEX = '#1A1A1A'
const LINE_HEX = '#2A2A2A'
const LINE_STRONG_HEX = '#5A5A56'

const PILL_W = 196
const PILL_H = 56
const PILL_R = 28

const BAR_H = 22
const BAR_R = 11
const BAR_GAP = 16

function measureDocRect(el) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  const sy = window.scrollY || window.pageYOffset || 0
  return {
    cx: r.left + r.width / 2,
    cy: r.top + sy + r.height / 2,
    w: r.width,
    h: r.height,
    top: r.top + sy,
    bottom: r.bottom + sy,
  }
}

/**
 * Single paused MorphSVGPlugin timeline per SVG path (src -> mid -> dst).
 * Driving ONE timeline per path guarantees the start/mid/end shapes never
 * compete or capture stale attributes on fast jumps, mid-page reloads, or
 * reverse scrolling.
 */
function buildMorphTimeline(pathEl, srcShape, midShape, dstShape) {
  const srcD = roundedRectPath(-srcShape.w / 2, -srcShape.h / 2, srcShape.w, srcShape.h, srcShape.r)
  const midD = roundedRectPath(-midShape.w / 2, -midShape.h / 2, midShape.w, midShape.h, midShape.r)
  const dstD = roundedRectPath(-dstShape.w / 2, -dstShape.h / 2, dstShape.w, dstShape.h, dstShape.r)

  gsap.set(pathEl, { attr: { d: srcD } })
  const tl = gsap.timeline({ paused: true })
  tl.fromTo(
    pathEl,
    { attr: { d: srcD } },
    { morphSVG: { shape: midD, shapeIndex: 0 }, duration: 0.5, ease: 'none' },
    0,
  )
  tl.to(
    pathEl,
    { morphSVG: { shape: dstD, shapeIndex: 0 }, duration: 0.5, ease: 'none' },
    0.5,
  )
  // Force initial shape computation cleanly so reverse/mid-page jumps are exact.
  tl.progress(0.5, true)
  tl.progress(0, true)
  return tl
}

/**
 * Flat SVG stage for scroll-scrubbed container morphs (Stage 1):
 *   Morph 1: Hero headline block -> solid pill -> About statement panel
 *   Morph 2: About statement panel -> three horizontal bars -> three project cards
 *
 * Desktop (>= 1024px, motion ok): exact document-space rects measured only on
 * refresh; zero DOM reparenting, zero layout reads during scroll frames.
 * Phones (< 1024px, motion ok): simpler CSS clip-path morphs, no pinning.
 * Reduced motion: hidden / final resting layouts everywhere.
 */
export default function MorphStage() {
  const reduced = useReducedMotion()
  const svgRef = useRef(null)
  const m1GroupRef = useRef(null)
  const m1PathRef = useRef(null)
  const m2GroupRefs = useRef([null, null, null])
  const m2PathRefs = useRef([null, null, null])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg || reduced) return

    const mm = gsap.matchMedia()

    // -----------------------------------------------------------------
    // Desktop: MorphSVGPlugin + GPU translate3d, deterministic scrub
    // -----------------------------------------------------------------
    mm.add('(min-width: 1024px)', () => {
      const heroSrc = document.querySelector('[data-hero-morph-src]')
      const heroCtas = document.querySelector('[data-hero-ctas]')
      const aboutPanel = document.getElementById('about-statement-panel')
      const aboutText = document.querySelector('[data-about-statement-text]')
      const marquee = document.querySelector('[data-marquee]')
      const cards = gsap.utils.toArray('[data-morph-card]')
      const cardInners = cards.map((c) => c.querySelector('[data-project-card-inner]'))

      const m1Group = m1GroupRef.current
      const m1Path = m1PathRef.current
      const m2Groups = m2GroupRefs.current.slice()
      const m2Paths = m2PathRefs.current.slice()

      if (
        !heroSrc ||
        !aboutPanel ||
        !aboutText ||
        cards.length < 3 ||
        !m1Group ||
        !m1Path ||
        m2Groups.some((g) => !g) ||
        m2Paths.some((p) => !p)
      ) {
        return
      }

      const easeMorph = gsap.parseEase(EASE_MORPH)
      const smooth = { p1: 0, p2: 0 }
      let m1Tl = null
      let m2Tls = [null, null, null]
      let geo = null

      const hideAll = () => {
        if (m1Group) m1Group.style.visibility = 'hidden'
        m2Groups.forEach((g) => {
          if (g) g.style.visibility = 'hidden'
        })
      }

      const applySurfaceVisibility = (target, showSurface) => {
        if (showSurface) {
          target.classList.remove('morph-surface-off')
        } else {
          target.classList.add('morph-surface-off')
        }
      }

      const restoreAllDOM = () => {
        hideAll()
        gsap.set(heroSrc, { clearProps: 'opacity,transform' })
        if (heroCtas) gsap.set(heroCtas, { clearProps: 'opacity,transform' })
        gsap.set(aboutText, { clearProps: 'opacity,transform' })
        if (marquee) gsap.set(marquee, { clearProps: 'opacity' })
        applySurfaceVisibility(aboutPanel, true)
        cards.forEach((c, i) => {
          applySurfaceVisibility(c, true)
          if (cardInners[i]) gsap.set(cardInners[i], { clearProps: 'opacity,transform' })
        })
      }

      const killMorphTweens = () => {
        m1Tl?.kill()
        m2Tls.forEach((t) => t?.kill())
        m1Tl = null
        m2Tls = [null, null, null]
      }

      const measureAndBuild = () => {
        // Ensure elements aren't transformed while measuring real layout rects.
        const prevHeroOp = heroSrc.style.opacity
        const prevAboutTr = aboutText.style.transform
        heroSrc.style.transform = ''
        aboutText.style.transform = ''

        const vw = window.innerWidth
        const vh = window.innerHeight
        svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`)

        const heroRect = measureDocRect(heroSrc)
        const aboutRect = measureDocRect(aboutPanel)
        const cardRects = cards.map((c) => {
          // Measure un-scaled resting height/width relative to sticky top offset.
          const prevTr = c.style.transform
          c.style.transform = ''
          const r = measureDocRect(c)
          c.style.transform = prevTr
          return r
        })

        heroSrc.style.opacity = prevHeroOp
        aboutText.style.transform = prevAboutTr

        if (!heroRect || !aboutRect || cardRects.some((r) => !r)) return

        // Scroll anchor points:
        // - Morph 1 finishes with About statement comfortably framed (~vh*0.30).
        // - Generous readable dwell (~240px+) before Morph 2 begins splitting.
        // - Morph 2 finishes with MarketForge cleanly docked (~vh*0.16).
        const m1StartY = 0
        const m1EndY = Math.max(120, aboutRect.top - vh * 0.30)
        const m2StartY = Math.max(m1EndY + 240, aboutRect.top + 40)
        const m2EndY = Math.max(m2StartY + 420, cardRects[0].top - vh * 0.16)

        const barW = Math.min(480, Math.round(vw * 0.44))
        const barBlockH = BAR_H * 3 + BAR_GAP * 2
        const barCenterX = vw / 2
        const barMidOffsets = [
          -barBlockH / 2 + BAR_H / 2,
          0,
          barBlockH / 2 - BAR_H / 2,
        ]

        const sliceH = aboutRect.h / 3
        const sliceOffsets = [-sliceH, 0, sliceH]

        geo = {
          vw,
          vh,
          heroRect,
          aboutRect,
          cardRects,
          m1StartY,
          m1EndY,
          m2StartY,
          m2EndY,
          barW,
          barCenterX,
          barMidOffsets,
          sliceH,
          sliceOffsets,
        }

        // Rebuild single paused MorphSVGPlugin timelines from fresh geometry.
        killMorphTweens()

        // Ensure MorphSVGPlugin is recognized (tree-shake safe)
        void MorphSVGPlugin

        // Morph 1: hero rect -> pill -> about rect
        m1Tl = buildMorphTimeline(
          m1Path,
          { w: heroRect.w, h: heroRect.h, r: 0 },
          { w: PILL_W, h: PILL_H, r: PILL_R },
          { w: aboutRect.w, h: aboutRect.h, r: 0 },
        )

        // Morph 2: 3 contiguous About slices -> 3 crisp horizontal bars -> 3 cards
        for (let i = 0; i < 3; i++) {
          m2Tls[i] = buildMorphTimeline(
            m2Paths[i],
            { w: aboutRect.w, h: sliceH + 1, r: 0 },
            { w: barW, h: BAR_H, r: BAR_R },
            { w: cardRects[i].w, h: cardRects[i].h, r: 0 },
          )
        }
      }

      const render = () => {
        if (!geo) return
        const sy = window.scrollY || window.pageYOffset || 0
        const {
          vw,
          vh,
          heroRect,
          aboutRect,
          cardRects,
          barCenterX,
          barMidOffsets,
          sliceOffsets,
        } = geo

        // -------------------------------------------------------------
        // Compute current morph progresses directly from scrollY
        // (smoothed by gsap quickTo-free scrub proxy only if needed;
        // Lenis already smooths scrollY cleanly at 60-120fps!).
        // -------------------------------------------------------------
        const p1 = clamp01((sy - geo.m1StartY) / (geo.m1EndY - geo.m1StartY))
        const p2 = clamp01((sy - geo.m2StartY) / (geo.m2EndY - geo.m2StartY))
        smooth.p1 = p1
        smooth.p2 = p2

        const m1Active = p1 > 0.06 && p1 < 0.87
        const m2Active = p2 > 0.12 && p2 < 0.87

        // ---------------- MORPH 1: Hero -> Pill -> About ----------------
        // Text finishes fading cleanly before the solid morph shape enters.
        const hTextOut = segProgress(p1, [0.04, 0.16], easeMorph)
        const hFade = 1 - hTextOut
        heroSrc.style.opacity = hFade < 0.004 ? '0' : hFade.toFixed(3)
        heroSrc.style.transform = hTextOut > 0 ? `translate3d(0, ${(-18 * hTextOut).toFixed(2)}px, 0)` : ''
        if (heroCtas) {
          heroCtas.style.opacity = hFade < 0.004 ? '0' : hFade.toFixed(3)
          heroCtas.style.transform = hTextOut > 0 ? `translate3d(0, ${(14 * hTextOut).toFixed(2)}px, 0)` : ''
        }

        if (m1Active) {
          const toMid = segProgress(p1, MORPH_TIMING.toMid, easeMorph)
          const toEnd = segProgress(p1, MORPH_TIMING.toEnd, easeMorph)
          const shapeFadeIn = segProgress(p1, [0.13, 0.21], easeMorph)
          // Crisp dark-surface transition (avoid lingering muddy mid-gray).
          const colorShift = segProgress(toEnd, [0.0, 0.42], easeMorph)
          const strokeFade = segProgress(toEnd, [0.22, 0.9], easeMorph)

          const midCx = vw / 2
          const midCy = vh / 2

          const srcScreenX = heroRect.cx
          const srcScreenY = heroRect.cy - sy
          const dstScreenX = aboutRect.cx
          const dstScreenY = aboutRect.cy - sy

          let cx
          let cy
          let fill
          let stroke
          let strokeOp
          if (p1 < MORPH_TIMING.toEnd[0]) {
            cx = lerp(srcScreenX, midCx, toMid)
            cy = lerp(srcScreenY, midCy, toMid)
            fill = FG_HEX
            stroke = LINE_STRONG_HEX
            strokeOp = 0
            m1Tl?.progress(toMid * 0.5)
          } else {
            cx = lerp(midCx, dstScreenX, toEnd)
            cy = lerp(midCy, dstScreenY, toEnd)
            fill = lerpColor(FG_HEX, SURFACE_HEX, colorShift)
            stroke = lerpColor(LINE_STRONG_HEX, LINE_HEX, toEnd)
            strokeOp = strokeFade
            m1Tl?.progress(0.5 + toEnd * 0.5)
          }

          m1Group.style.visibility = 'visible'
          m1Group.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`
          m1Path.setAttribute('fill', fill)
          m1Path.setAttribute('fill-opacity', shapeFadeIn.toFixed(3))
          m1Path.setAttribute('stroke', stroke)
          m1Path.setAttribute('stroke-opacity', strokeOp.toFixed(3))
        } else {
          m1Group.style.visibility = 'hidden'
        }

        // ---------------- MORPH 2: About -> 3 Bars -> 3 Cards ----------------
        // Dim the marquee quietly while the 3 horizontal bars cross over it.
        if (marquee) {
          const mDimIn = segProgress(p2, [0.2, 0.36], easeMorph)
          const mDimOut = segProgress(p2, [0.68, 0.86], easeMorph)
          const mOp = 1 - 0.82 * mDimIn * (1 - mDimOut)
          marquee.style.opacity = mOp > 0.996 ? '' : mOp.toFixed(3)
        }

        if (m2Active) {
          const toMid = segProgress(p2, MORPH_TIMING.toMid, easeMorph)
          const toEnd = segProgress(p2, MORPH_TIMING.toEnd, easeMorph)
          const splitBlend = segProgress(p2, [0.14, 0.3], easeMorph)
          // Snap fill briskly from solid #F2F2F0 bar -> crisp #1A1A1A card + outline.
          const cardColorShift = segProgress(toEnd, [0.0, 0.36], easeMorph)
          const cardStrokeFade = segProgress(toEnd, [0.18, 0.88], easeMorph)
          // Slightly lower mid-hold so bars clear the "Selected work." heading line.
          const midBaseCy = vh * 0.56

          for (let i = 0; i < 3; i++) {
            const g = m2Groups[i]
            const path = m2Paths[i]
            const srcX = aboutRect.cx
            const srcY = aboutRect.cy + sliceOffsets[i] - sy
            const midX = barCenterX
            const midY = midBaseCy + barMidOffsets[i]
            const dstX = cardRects[i].cx
            const dstY = cardRects[i].cy - sy

            let cx
            let cy
            let fill
            let stroke
            let strokeOp
            if (p2 < MORPH_TIMING.toEnd[0]) {
              cx = lerp(srcX, midX, toMid)
              cy = lerp(srcY, midY, toMid)
              fill = lerpColor(SURFACE_HEX, FG_HEX, splitBlend)
              stroke = LINE_HEX
              strokeOp = 1 - splitBlend
              m2Tls[i]?.progress(toMid * 0.5)
            } else {
              cx = lerp(midX, dstX, toEnd)
              cy = lerp(midY, dstY, toEnd)
              fill = lerpColor(FG_HEX, SURFACE_HEX, cardColorShift)
              stroke = lerpColor(LINE_STRONG_HEX, LINE_HEX, toEnd)
              strokeOp = cardStrokeFade
              m2Tls[i]?.progress(0.5 + toEnd * 0.5)
            }

            g.style.visibility = 'visible'
            g.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`
            path.setAttribute('fill', fill)
            path.setAttribute('stroke', stroke)
            path.setAttribute('stroke-opacity', strokeOp.toFixed(3))
          }
        } else {
          m2Groups.forEach((g) => {
            g.style.visibility = 'hidden'
          })
        }

        // ---------------- Real DOM Surface & Text Hand-offs ----------------
        // About panel surface is owned by Morph 1 during its end hand-off,
        // and by Morph 2 during its split. Fully visible when resting in About.
        const aboutSurfaceShown = p1 >= 0.855 && p2 <= 0.135
        applySurfaceVisibility(aboutPanel, aboutSurfaceShown)

        // About text fades IN after Morph 1 lands (0.84 -> 1.0) and OUT before
        // Morph 2 splits (0.0 -> 0.14). Fully readable between Morph 1 & Morph 2!
        const aboutTextIn = segProgress(p1, MORPH_TIMING.textIn, easeMorph)
        const aboutTextOut = segProgress(p2, [0.0, 0.14], easeMorph)
        const aboutTextOp = aboutTextIn * (1 - aboutTextOut)
        const aboutTextY = (1 - aboutTextIn) * 12 - aboutTextOut * 10
        aboutText.style.opacity = aboutTextOp < 0.004 ? '0' : aboutTextOp.toFixed(3)
        aboutText.style.transform =
          Math.abs(aboutTextY) > 0.05 ? `translate3d(0, ${aboutTextY.toFixed(2)}px, 0)` : ''

        // Project card surfaces & content fade IN cleanly once Morph 2 docks.
        const cardSurfaceShown = p2 >= 0.855
        const cardTextIn = segProgress(p2, MORPH_TIMING.textIn, easeMorph)
        cards.forEach((card, i) => {
          applySurfaceVisibility(card, cardSurfaceShown)
          const inner = cardInners[i]
          if (!inner) return
          // Card 0 sits directly in view so reveal it cleanly on dock; cards 1 & 2
          // are fully visible as soon as the morph completes.
          inner.style.opacity = cardTextIn < 0.004 ? '0' : cardTextIn.toFixed(3)
          inner.style.transform =
            cardTextIn < 0.999 ? `translate3d(0, ${((1 - cardTextIn) * 12).toFixed(2)}px, 0)` : ''
        })
      }

      // Single-flight ticker render tied cleanly to GSAP + Lenis tick.
      measureAndBuild()
      render()

      const onRefresh = () => {
        measureAndBuild()
        render()
      }
      ScrollTrigger.addEventListener('refresh', onRefresh)
      gsap.ticker.add(render)

      return () => {
        gsap.ticker.remove(render)
        ScrollTrigger.removeEventListener('refresh', onRefresh)
        killMorphTweens()
        restoreAllDOM()
      }
    })

    // -----------------------------------------------------------------
    // Phone / narrow (< 1024px): simpler CSS clip-path morphs, NO pin
    // -----------------------------------------------------------------
    mm.add('(max-width: 1023.5px)', () => {
      hideSvg(svg)
      const aboutPanel = document.getElementById('about-statement-panel')
      const aboutText = document.querySelector('[data-about-statement-text]')
      const cards = gsap.utils.toArray('[data-morph-card]')
      const triggers = []

      if (aboutPanel) {
        triggers.push(
          gsap.fromTo(
            aboutPanel,
            { clipPath: 'inset(10% 8% 10% 8% round 28px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: EASE_MORPH,
              scrollTrigger: {
                trigger: aboutPanel,
                start: 'top 92%',
                end: 'top 42%',
                scrub: 0.3,
              },
            },
          ),
        )
      }
      if (aboutText) {
        triggers.push(
          gsap.fromTo(
            aboutText,
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: aboutPanel,
                start: 'top 56%',
                end: 'top 32%',
                scrub: 0.3,
              },
            },
          ),
        )
      }
      cards.forEach((card) => {
        const inner = card.querySelector('[data-project-card-inner]')
        triggers.push(
          gsap.fromTo(
            card,
            { clipPath: 'inset(16% 0% 16% 0% round 14px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              ease: EASE_MORPH,
              scrollTrigger: {
                trigger: card,
                start: 'top 95%',
                end: 'top 55%',
                scrub: 0.3,
              },
            },
          ),
        )
        if (inner) {
          triggers.push(
            gsap.fromTo(
              inner,
              { opacity: 0, y: 10 },
              {
                opacity: 1,
                y: 0,
                ease: 'none',
                scrollTrigger: {
                  trigger: card,
                  start: 'top 72%',
                  end: 'top 45%',
                  scrub: 0.3,
                },
              },
            ),
          )
        }
      })

      return () => {
        triggers.forEach((tw) => {
          tw.scrollTrigger?.kill()
          tw.kill()
        })
        if (aboutPanel) gsap.set(aboutPanel, { clearProps: 'clipPath' })
        if (aboutText) gsap.set(aboutText, { clearProps: 'opacity,transform' })
        cards.forEach((card) => {
          gsap.set(card, { clearProps: 'clipPath' })
          const inner = card.querySelector('[data-project-card-inner]')
          if (inner) gsap.set(inner, { clearProps: 'opacity,transform' })
        })
        svg.style.display = ''
      }
    })

    return () => mm.revert()
  }, [reduced])

  if (reduced) return null

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      fill="none"
    >
      <g ref={m1GroupRef} style={{ visibility: 'hidden' }}>
        <path ref={m1PathRef} strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </g>
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          ref={(node) => {
            m2GroupRefs.current[i] = node
          }}
          style={{ visibility: 'hidden' }}
        >
          <path
            ref={(node) => {
              m2PathRefs.current[i] = node
            }}
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
    </svg>
  )
}

function hideSvg(svg) {
  svg.style.display = 'none'
}
