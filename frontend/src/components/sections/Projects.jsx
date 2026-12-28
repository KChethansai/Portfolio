import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { projects } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'

const [flagship, ...rest] = projects
const YEARS = projects.map((p) => Number(p.year)).filter(Number.isFinite)
const META = `${projects.length} projects · ${Math.min(...YEARS)} – ${Math.max(...YEARS)}`

// Hand-authored, deterministic curve. Illustrative only — no real trading data.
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

const PANEL = 'group flex flex-col border border-line bg-surface transition-colors duration-300 hover:border-line-strong'
const TITLE = 'display transition-colors duration-300 group-hover:text-acid'
const BULLET = 'relative pl-4 text-sm leading-relaxed text-ink-muted before:absolute before:left-0 before:top-[0.72em] before:h-px before:w-2 before:bg-line-strong'
const LINK = 'group/link mono inline-flex items-center gap-1.5 border-b border-line pb-0.5 text-ink transition-colors duration-300 hover:border-acid hover:text-acid'
const ARROW = 'transition-transform duration-300 ease-out group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5'
const MONO_MUTED = 'mono text-ink-muted'

function Rings() {
  return (
    <span aria-hidden="true" className="relative flex h-10 w-10 items-center justify-center">
      <span className="absolute inset-0 rounded-full border border-line-strong" />
      <span className="absolute inset-[7px] rounded-full border border-line" />
      <span className="absolute inset-[14px] rounded-full border border-line-strong" />
      <span className="h-1 w-1 rounded-full bg-acid" />
    </span>
  )
}

function Board() {
  return (
    <span aria-hidden="true" className="flex h-10 items-end gap-[5px]">
      {[[16, 8], [18, 9, 5], [9, 14]].map((column, i) => (
        <span key={i} className="flex w-[6px] flex-col justify-end gap-[3px]">
          {column.map((height, j) => (
            <span
              key={j}
              style={{ height }}
              className={`block w-full ${i === 1 && j === 0 ? 'bg-acid' : 'bg-line-strong'}`}
            />
          ))}
        </span>
      ))}
    </span>
  )
}

const MOTIFS = { 'ai-health': Rings, kanvora: Board }
const LINK_KEYS = [['website', 'View live'], ['github', 'GitHub']]

function Links({ links, name, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${className}`}>
      {LINK_KEYS.filter(([key]) => links[key]).map(([key, label]) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label} — ${name}`}
          className={LINK}
        >
          {label}
          <span aria-hidden="true" className={ARROW}>↗</span>
        </a>
      ))}
    </div>
  )
}

function PnlChart({ dates, stocks, animated }) {
  const [start, end] = dates.split('–').map((s) => s.trim())
  return (
    <div className="flex flex-col justify-between bg-background p-5 lg:flex-1 lg:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <p className="mono text-acid">Simulated P&amp;L · illustrative</p>
        <p className={`${MONO_MUTED} shrink-0`}>{stocks} stocks</p>
      </div>

      <svg
        viewBox={`0 0 ${PLOT_W} 300`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="mt-5 max-h-[420px] min-h-[200px] w-full flex-1"
      >
        <defs>
          <linearGradient id="mf-pnl-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--cobalt)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--cobalt)" stopOpacity="0" />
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
          <line key={`h${y}`} x1="0" x2={PLOT_W} y1={y} y2={y} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
        ))}
        {GRID.x.map((x) => (
          <line key={`v${x}`} x1={x} x2={x} y1="0" y2="300" stroke="var(--line)" strokeOpacity="0.55" vectorEffect="non-scaling-stroke" />
        ))}

        <g clipPath="url(#mf-pnl-reveal)">
          <path d={AREA} fill="url(#mf-pnl-fill)" />
          <path
            d={LINE}
            fill="none"
            stroke="var(--cobalt)"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>

      <p className="sr-only">
        Illustrative simulated profit-and-loss curve for {flagship.title}: an upward trend
        with several pullbacks between {start} and {end}. Decorative only — not real trading
        results or user data.
      </p>

      <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-3">
        <span className={MONO_MUTED}>{start}</span>
        <span className={MONO_MUTED}>{end}</span>
      </div>
    </div>
  )
}

export default function Projects() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (reduced) {
      gsap.set(root.querySelectorAll('[data-reveal]'), { autoAlpha: 1, y: 0 })
      return
    }

    const ctx = gsap.context(() => {
      root.querySelectorAll('[data-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 26, autoAlpha: 0 }, {
          y: 0,
          autoAlpha: 1,
          duration: 0.85,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })

      const reveal = root.querySelector('[data-pnl-reveal]')
      if (reveal) {
        gsap.fromTo(reveal, { scaleX: 0 }, {
          scaleX: 1,
          transformOrigin: '0px 0px',
          duration: 1.7,
          ease: 'power2.inOut',
          scrollTrigger: { trigger: chartRef.current, start: 'top 85%', once: true },
        })
      }
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="projects" ref={rootRef} aria-labelledby="projects-heading" className="relative border-t border-line">
      <div className="shell py-[clamp(5rem,10vw,9rem)]">
        <header className="grid gap-7 border-b border-line pb-7 md:grid-cols-12 md:items-end md:gap-6">
          <div className="md:col-span-8">
            <p data-reveal className="eyebrow">02 / Projects</p>
            <h2 id="projects-heading" data-reveal className="display mt-5 text-[clamp(2.6rem,7.5vw,6rem)]">
              Selected work
            </h2>
          </div>
          <p data-reveal className={`${MONO_MUTED} md:col-span-4 md:pb-2 md:text-right`}>{META}</p>
        </header>

        {/* Flagship — MarketForge */}
        <article
          id={`project-${flagship.id}`}
          data-reveal
          className="group mt-10 scroll-mt-24 grid border border-line bg-surface transition-colors duration-300 hover:border-line-strong lg:grid-cols-12"
        >
          <div className="flex flex-col p-5 sm:p-7 lg:col-span-7 lg:p-10">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
              <span className={MONO_MUTED}>01</span>
              <span className={MONO_MUTED}>{flagship.role} / {flagship.dates}</span>
            </div>

            <h3 className={`${TITLE} mt-7 text-[clamp(2.5rem,5.2vw,5rem)]`}>{flagship.title}</h3>
            <p className="mono mt-3 text-acid">{flagship.subtitle}</p>
            <p className="mt-5 max-w-[54ch] text-sm leading-relaxed text-ink-muted md:text-base">
              {flagship.summary}
            </p>

            <ul className="mt-7 max-w-[62ch] space-y-3 border-t border-line pt-6">
              {flagship.bullets.map((bullet) => (
                <li key={bullet} className={BULLET}>{bullet}</li>
              ))}
            </ul>

            <div className="mt-auto pt-9">
              <p className={MONO_MUTED}>{flagship.tech.join(' / ')}</p>
              <div className="mt-6 flex flex-wrap items-end justify-between gap-6 border-t border-line pt-6">
                <div>
                  <p className="display text-[clamp(2.75rem,4.5vw,3.5rem)] leading-[0.85]">
                    {flagship.metric.value}
                  </p>
                  <p className={`${MONO_MUTED} mt-2`}>{flagship.metric.label}</p>
                </div>
                <Links links={flagship.links} name={flagship.title} className="pb-1" />
              </div>
            </div>
          </div>

          <div ref={chartRef} className="border-t border-line lg:col-span-5 lg:flex lg:border-l lg:border-t-0">
            <PnlChart dates={flagship.dates} stocks={flagship.metric.value} animated={!reduced} />
          </div>
        </article>

        {/* Secondary projects */}
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-[1.15fr_0.85fr]">
          {rest.map((project, i) => {
            const Motif = MOTIFS[project.id]
            return (
              <article key={project.id} id={`project-${project.id}`} data-reveal className={`${PANEL} scroll-mt-24`}>
                <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
                  <span className={MONO_MUTED}>{String(i + 2).padStart(2, '0')}</span>
                  <span className="flex items-center gap-4">
                    {Motif && <Motif />}
                    <span className={MONO_MUTED}>{project.year}</span>
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5 md:p-6">
                  <h3 className={`${TITLE} text-[clamp(1.75rem,3.2vw,2.5rem)]`}>{project.title}</h3>
                  <p className={`${MONO_MUTED} mt-2`}>{project.subtitle}</p>
                  <p className="mt-4 text-sm leading-relaxed text-ink-muted">{project.summary}</p>

                  <ul className="mt-5">
                    <li className={BULLET}>{project.bullets[0]}</li>
                  </ul>

                  <div className="mt-auto pt-8">
                    <p className={MONO_MUTED}>{project.tech.join(' / ')}</p>
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-5 border-t border-line pt-5">
                      <div>
                        <p className="display text-[clamp(2rem,3.5vw,2.75rem)] leading-[0.85]">
                          {project.metric.value}
                        </p>
                        <p className={`${MONO_MUTED} mt-2`}>{project.metric.label}</p>
                      </div>
                      <Links links={project.links} name={project.title} className="pb-1" />
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
