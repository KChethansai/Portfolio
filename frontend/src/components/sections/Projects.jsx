import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { projects } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'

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
        <p className="mono shrink-0 text-muted">{project.metric.value} stocks</p>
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
      <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-3">
        <span className="mono text-muted">{start}</span>
        <span className="mono text-muted">{end}</span>
      </div>
    </div>
  )
}

function ProjectCard({ project, index, animated }) {
  const flagship = project.flagship
  return (
    <article
      id={`project-${project.id}`}
      data-stack-card
      className="group scroll-mt-28 border border-line bg-surface lg:sticky"
      style={{ top: `calc(6rem + ${index * 0.875}rem)` }}
    >
      <div className="grid lg:grid-cols-12">
        <div className={`flex flex-col p-5 sm:p-7 lg:p-10 ${flagship ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-4">
            <span className="mono text-muted">{String(index + 1).padStart(2, '0')}</span>
            <span className="mono text-muted">
              {project.role} / {project.dates}
            </span>
          </div>

          <h3 className="display mt-7 text-[clamp(2.2rem,5vw,4.25rem)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2">
            {project.title}
          </h3>
          <p className="mono mt-3 text-muted">{project.subtitle}</p>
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

export default function Projects() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return

    const ctx = gsap.context(() => {
      revealLines(root)
      revealFades(root)

      const reveal = root.querySelector('[data-pnl-reveal]')
      if (reveal) {
        gsap.fromTo(reveal, { scaleX: 0 }, {
          scaleX: 1,
          transformOrigin: '0px 0px',
          duration: 1.7,
          ease: 'power2.inOut',
          scrollTrigger: { trigger: '[data-stack-card]', start: 'top 80%', once: true },
        })
      }
    }, root)

    // Effect 4: desktop pinned stack — each card scales/dims as the next
    // slides over it. Sticky CSS does the pinning; GSAP only transforms.
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px)', () => {
      const cards = gsap.utils.toArray('[data-stack-card]', root)
      cards.forEach((card, i) => {
        const next = cards[i + 1]
        if (!next) return
        gsap.to(card, {
          scale: 0.94,
          opacity: 0.45,
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: 'top top+=180',
            scrub: true,
          },
        })
      })
    })

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [reduced])

  return (
    <section id="projects" ref={rootRef} aria-labelledby="projects-heading" className="border-t border-line">
      <div className="shell section">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <SectionHeading eyebrow="02 / Projects" id="projects-heading" lines={['Selected', 'work.']} />
          <p data-fade className="mono pb-2 text-muted">
            {projects.length} projects
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-6 lg:gap-[14vh]">
          {projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} animated={!reduced} />
          ))}
        </div>
      </div>
    </section>
  )
}
