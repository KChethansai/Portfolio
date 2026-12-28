import { useEffect, useRef } from 'react'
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
import { gsap } from '@/lib/gsap'

// Hand-authored deterministic curve. Illustrative only — no real trading data.
const CURVE = [
  2, 5, 3, 8, 6, 11, 9, 7, 12, 16, 13, 10, 14, 19, 17, 22, 20, 26, 23, 28, 25,
  31, 29, 34, 38, 35, 41, 39, 45, 50, 47, 53, 57,
]
const PLOT_W = 560
const PLOT_BASE = 260
const POINTS = CURVE.map((v, i) => [
  (i / (CURVE.length - 1)) * PLOT_W,
  PLOT_BASE - 10 - v * 3.2,
])
const LINE = POINTS.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const AREA = `${LINE} L${PLOT_W},${PLOT_BASE} L0,${PLOT_BASE} Z`
const GRID = { y: [60, 120, 180, 240], x: [0, 140, 280, 420, PLOT_W] }

const LINK_KEYS = [['website', 'View live'], ['github', 'GitHub']]

function Links({ links, name }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      {LINK_KEYS.filter(([key]) => links[key]).map(([key, label]) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label} — ${name}`}
          className="link-line mono group/link inline-flex items-center gap-1.5 text-fg"
        >
          {label}
          <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5">
            ↗
          </span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ))}
    </div>
  )
}

function PnlChart({ project, animated }) {
  const [start, end] = project.dates.split('–').map((s) => s.trim())
  return (
    <div className="flex flex-col justify-between bg-bg p-5 lg:flex-1 lg:p-7" aria-hidden="true">
      <div className="flex items-start justify-between gap-4">
        <p className="mono text-fg">Simulated P&amp;L · illustrative</p>
      </div>
      <svg
        viewBox={`0 0 ${PLOT_W} 300`}
        preserveAspectRatio="none"
        className="mt-5 max-h-[380px] min-h-[180px] w-full flex-1"
      >
        <defs>
          <linearGradient id="mf-pnl-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2F2F0" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#F2F2F0" stopOpacity="0" />
          </linearGradient>
          <clipPath id="mf-pnl-reveal">
            <rect
              data-pnl-reveal
              width={PLOT_W}
              height="300"
              transform={animated ? 'scale(0 1)' : undefined}
            />
          </clipPath>
        </defs>
        {GRID.y.map((y) => (
          <line key={`h${y}`} x1="0" x2={PLOT_W} y1={y} y2={y} stroke="#2A2A2A" vectorEffect="non-scaling-stroke" />
        ))}
        {GRID.x.map((x) => (
          <line key={`v${x}`} x1={x} x2={x} y1="0" y2="300" stroke="#2A2A2A" strokeOpacity="0.6" vectorEffect="non-scaling-stroke" />
        ))}
        <g clipPath="url(#mf-pnl-reveal)">
          <path d={AREA} fill="url(#mf-pnl-fill)" />
          <path
            d={LINE}
            fill="none"
            stroke="#F2F2F0"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
      <p className="sr-only">
        Illustrative simulated profit-and-loss curve for {project.title}: an upward trend with
        several pullbacks between {start} and {end}. Decorative only — not real trading results
        or user data.
      </p>
    </div>
  )
}

export default function ProjectCard({ project, index, animated }) {
  const flagship = project.flagship
  const cardRef = useRef(null)
  const innerRef = useRef(null)
  const svgRef = useRef(null)
  const outerRef = useRef(null)
  const bandRefs = useRef([null, null, null])

  // Morph 2 (second half): each real project card opens from 3 soft dark
  // horizontal bands that fuse seamlessly edge-to-edge into its exact sharp
  // #1A1A1A frame. Zero hand-off flash, zero edge mismatch, exact reverse.
  useEffect(() => {
    if (!animated) return
    const card = cardRef.current
    const inner = innerRef.current
    const svg = svgRef.current
    const outer = outerRef.current
    const bands = bandRefs.current.slice()
    if (!card || !inner || !svg || !outer || bands.some((b) => !b)) return

    const ease = gsap.parseEase(EASE_MORPH)
    let w = card.offsetWidth || 1
    let h = card.offsetHeight || 1
    let lastP = 0
    const mm = gsap.matchMedia()

    const paint = (p, isDesktop) => {
      lastP = p
      const mergeT = segProgress(p, [0.0, 0.88], ease)
      // Tight content overlap so cards never look like giant empty slabs.
      const textIn = segProgress(p, [0.24, 0.76], ease)
      inner.style.opacity = textIn < 0.004 ? '0' : textIn.toFixed(3)
      inner.style.transform = textIn < 0.998 ? `translate3d(0, ${((1 - textIn) * 12).toFixed(2)}px, 0)` : ''

      // Once merged, show the single crisp outer border with zero internal seams.
      if (mergeT >= 0.985) {
        outer.style.visibility = 'visible'
        bands.forEach((b) => {
          b.style.visibility = 'hidden'
        })
        setRectBox(outer, 0.5, 0.5, w - 1, h - 1, 0, MORPH_COLORS.surface, 1, MORPH_COLORS.line, 1)
        return
      }

      const outerFade = segProgress(mergeT, [0.82, 0.99], ease)
      outer.style.visibility = outerFade > 0.01 ? 'visible' : 'hidden'
      setRectBox(outer, 0.5, 0.5, w - 1, h - 1, 0, MORPH_COLORS.surface, outerFade, MORPH_COLORS.line, outerFade)

      const sliceH = (h - 1) / 3
      const barW = isDesktop ? Math.min(680, Math.round(w * 0.62)) : Math.round(w * 0.84)
      const barH = isDesktop ? 38 : 30
      const barGap = isDesktop ? 16 : 12
      const totalBarsH = barH * 3 + barGap * 2
      const barsTop = isDesktop ? 28 : 20

      const fill = lerpColor(MORPH_COLORS.surface2, MORPH_COLORS.surface, mergeT)
      const stroke = lerpColor(MORPH_COLORS.lineStrong, MORPH_COLORS.line, mergeT)
      const rx = lerp(barH / 2, 0, mergeT)
      const bandOp = 1 - outerFade

      for (let i = 0; i < 3; i++) {
        const b = bands[i]
        b.style.visibility = bandOp > 0.005 ? 'visible' : 'hidden'
        const srcY = barsTop + i * (barH + barGap)
        const dstY = 0.5 + i * sliceH
        const bw = lerp(barW, w - 1, mergeT)
        const bh = lerp(barH, sliceH + 0.5, mergeT)
        const bx = lerp((w - barW) / 2, 0.5, mergeT)
        const by = lerp(Math.min(srcY, h - totalBarsH + i * (barH + barGap)), dstY, mergeT)
        setRectBox(b, bx, by, bw, bh, rx, fill, bandOp, stroke, bandOp)
      }
    }

    const stopObserve = observeSurface(card, svg, (nw, nh) => {
      w = nw
      h = nh
      paint(lastP, window.innerWidth >= 1024)
    })

    const bind = (isDesktop) => {
      const driver = createMorphDriver(
        {
          trigger: card,
          start: isDesktop ? 'top 98%' : 'top 96%',
          end: isDesktop ? 'top 74%' : 'top 78%',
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
      inner.style.opacity = ''
      inner.style.transform = ''
    }
  }, [animated])

  return (
    <article
      id={`project-${project.id}`}
      ref={cardRef}
      data-stack-card
      data-morph-card={project.id}
      className={`group scroll-mt-28 lg:sticky ${
        animated ? 'has-morph-svg' : 'border border-line bg-surface'
      }`}
      style={{ top: `calc(6rem + ${index * 0.875}rem)` }}
    >
      {animated && (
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
      )}
      <div ref={innerRef} data-project-card-inner className="morph-svg-content grid lg:grid-cols-12">
        <div className={`flex flex-col p-5 sm:p-7 lg:p-10 ${flagship ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
            <span className="mono text-muted">
              {project.role} / {project.dates}
            </span>
          </div>

          <h3 className="display mt-7 text-[clamp(2.2rem,5vw,4.25rem)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2">
            {project.title}
          </h3>
          <p className="mt-5 max-w-[54ch] text-sm leading-relaxed text-muted md:text-base">
            {project.summary}
          </p>

          <ul className="mt-7 max-w-[62ch] space-y-3 border-t border-line pt-6">
            {project.bullets.map((bullet) => (
              <li key={bullet} className="relative pl-4 text-sm leading-relaxed text-muted before:absolute before:left-0 before:top-[0.72em] before:h-px before:w-2 before:bg-line-strong">
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-9">
            <p className="mono text-muted">{project.tech.join(' / ')}</p>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6">
              <div>
                <p className="display text-[clamp(2.5rem,4.5vw,3.5rem)] leading-[0.85]">
                  {project.metric.value}
                </p>
                <p className="mono mt-2 text-muted">{project.metric.label}</p>
              </div>
              <Links links={project.links} name={project.title} />
            </div>
          </div>
        </div>

        {flagship && (
          <div className="border-t border-line lg:col-span-5 lg:flex lg:border-l lg:border-t-0">
            <PnlChart project={project} animated={animated} />
          </div>
        )}
      </div>
    </article>
  )
}
