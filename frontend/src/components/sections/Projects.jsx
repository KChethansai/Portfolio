import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { projects } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { DUR_LINE, EASE, revealFades, revealLines } from '@/lib/motion'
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
    <div className="flex flex-col justify-between bg-bg p-4 lg:flex-1 lg:p-6" aria-hidden="true">
      <div className="flex items-start justify-between gap-4">
        <p className="mono text-fg">Simulated P&amp;L · illustrative</p>
      </div>
      <svg
        viewBox={`0 0 ${PLOT_W} 300`}
        preserveAspectRatio="none"
        className="mt-3 max-h-[210px] min-h-[140px] w-full flex-1"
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

function SkeletonCard() {
  return (
    <div aria-hidden="true" className="border border-line bg-surface p-2.5">
      <div className="h-1.5 w-3/4 bg-line-strong" />
      <div className="mt-2 h-1.5 w-1/2 bg-line" />
    </div>
  )
}

// Kanvora: three-column collaboration board (Backlog / In progress / Done)
// with one highlighted card travelling between columns — the drag-and-drop
// movement the app is built around. Illustrative mock: no real board data.
function KanvoraBoard() {
  const columns = ['Backlog', 'In progress', 'Done']
  return (
    <div className="flex flex-col justify-between bg-bg p-4 lg:flex-1 lg:p-6" aria-hidden="true">
      <p className="mono text-fg">Collaboration board · illustrative</p>

      <div className="my-6 flex-1 lg:my-0" style={{ '--kanvora-step': 'calc(100% + 0.5rem)' }}>
        <div className="grid grid-cols-3 gap-2">
          {columns.map((name) => (
            <p key={name} className="mono truncate text-muted">
              {name}
            </p>
          ))}
        </div>
        <div className="relative mt-3 grid grid-cols-3 gap-2">
          {columns.map((name) => (
            <div key={name} className="flex flex-col gap-2">
              <div className="h-[52px]" />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ))}
          <div
            className="kanvora-moving-card absolute left-0 top-0 h-[52px] border border-fg bg-surface-2 p-2.5"
            style={{ width: 'calc((100% - 1rem) / 3)' }}
          >
            <div className="h-1.5 w-3/4 bg-fg" />
            <div className="mt-2 h-1.5 w-1/2 bg-line-strong" />
            <div className="mt-2.5 flex gap-1.5">
              <span className="h-1.5 w-4 bg-line-strong" />
              <span className="h-1.5 w-4 bg-line-strong" />
            </div>
          </div>
        </div>
      </div>

      <p className="mono flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-muted">
        <span>Drag &amp; drop</span>
        <span>Socket.IO sync</span>
        <span>Roles</span>
      </p>
      <p className="sr-only">
        Illustrative mock of a three-column collaboration board. A highlighted card moves from
        Backlog to In progress to Done, representing drag-and-drop reordering with real-time sync.
      </p>
    </div>
  )
}

// MediCheck: symptom selection flowing into ranked model output. Illustrative
// mock only — selected chips are example inputs, result rows are unlabelled
// candidates with no scores, conditions, diagnoses, or medical advice shown.
function MediCheckPanel() {
  const symptoms = ['Fever', 'Cough', 'Fatigue', 'Headache', 'Nausea', 'Back pain']
  const selected = new Set(['Fever', 'Fatigue'])
  const candidates = [
    { label: 'Candidate 1', fill: 1 },
    { label: 'Candidate 2', fill: 0.68 },
    { label: 'Candidate 3', fill: 0.42 },
  ]
  return (
    <div className="flex flex-col justify-between bg-bg p-4 lg:flex-1 lg:p-6" aria-hidden="true">
      <p className="mono text-fg">Symptom classifier · illustrative</p>

      <div className="my-6 flex flex-1 items-stretch gap-3 lg:my-0">
        <div className="flex flex-1 flex-col border border-line p-3">
          <p className="mono text-muted">Symptoms</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {symptoms.map((s) => (
              <span
                key={s}
                className={`border px-2 py-1 text-xs ${selected.has(s) ? 'border-fg bg-surface-2 text-fg' : 'border-line text-muted'}`}
              >
                {s}
              </span>
            ))}
          </div>
          <p className="mono mt-auto pt-3 text-muted">Example inputs</p>
        </div>

        <span aria-hidden="true" className="self-center text-muted">
          →
        </span>

        <div className="flex flex-1 flex-col border border-line p-3">
          <p className="mono text-muted">Model output</p>
          <div className="mt-3 space-y-3">
            {candidates.map((c, i) => (
              <div key={c.label}>
                <p className="text-xs text-fg">{c.label}</p>
                <div className="mt-1.5 h-1.5 bg-line">
                  <div
                    className="medicheck-fill h-full bg-fg"
                    style={{ '--fill': c.fill, animationDelay: `${i * 0.35}s` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mono mt-auto pt-3 text-muted">Ranked output · no diagnosis</p>
        </div>
      </div>

      <p className="mono flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-muted">
        <span>XGBoost model</span>
        <span>FastAPI</span>
        <span>OCR extraction</span>
      </p>
      <p className="sr-only">
        Illustrative mock of the symptom selection panel flowing into a ranked model output panel.
        It shows example inputs and unlabelled candidate rows only — no diagnosis, condition, or
        accuracy figure is presented.
      </p>
    </div>
  )
}

function ProjectCard({ project, index, animated }) {
  const flagship = project.flagship
  return (
    <article
      id={`project-${project.id}`}
      data-stack-card
      className="group relative scroll-mt-24 border border-line bg-surface lg:sticky lg:min-h-[490px]"
      style={{ top: `calc(5.25rem + ${index * 0.75}rem)`, zIndex: index + 1 }}
    >
      {project.id === 'ai-health' && (
        <span id="project-medicheck" aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-px scroll-mt-24" />
      )}
      <div data-stack-inner className="grid lg:min-h-[488px] lg:grid-cols-12">
        <div className="flex flex-col p-5 sm:p-6 lg:col-span-7 lg:px-8 lg:py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-3">
            <span className="mono text-muted">
              {project.role} / {project.dates}
            </span>
          </div>

          <h3 className="display mt-4 text-[clamp(1.9rem,min(3.8vw,6vh),3.4rem)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2">
            {project.title}
          </h3>
          <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-muted">
            {project.summary}
          </p>

          <ul className="mt-4 max-w-[62ch] space-y-2 border-t border-line pt-4">
            {project.bullets.map((bullet) => (
              <li key={bullet} className="relative pl-4 text-[0.875rem] leading-snug text-muted before:absolute before:left-0 before:top-[0.65em] before:h-px before:w-2 before:bg-line-strong">
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-5">
            <p className="mono mb-3 text-muted">{project.tech.join(' / ')}</p>
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
              <div>
                <p className="display text-[clamp(2rem,3.6vw,2.9rem)] leading-[0.85]">
                  {project.metric.value}
                </p>
                <p className="mono mt-1.5 text-muted">{project.metric.label}</p>
              </div>
              <Links links={project.links} name={project.title} />
            </div>
          </div>
        </div>

        <div className="flex flex-col border-t border-line lg:col-span-5 lg:border-l lg:border-t-0">
          {flagship ? (
            <PnlChart project={project} animated={animated} />
          ) : project.id === 'kanvora' ? (
            <KanvoraBoard />
          ) : (
            <MediCheckPanel />
          )}
        </div>
      </div>
    </article>
  )
}

export default function Projects({ morphLead = false } = {}) {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  // Visibility-gate CSS visuals (Kanvora card, MediCheck fills) via a single
  // shared Set updated by IntersectionObserver and a covered Set updated by
  // ScrollTrigger — zero getBoundingClientRect() inside onUpdate.
  const inViewRef = useRef(new Set())
  const coveredRef = useRef(new Set())

  const syncVisualActive = (card) => {
    card.classList.toggle(
      'project-visual-active',
      inViewRef.current.has(card) && !coveredRef.current.has(card),
    )
  }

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
          duration: DUR_LINE,
          ease: EASE,
          scrollTrigger: { trigger: '[data-stack-card]', start: 'top 80%', once: true },
        })
      }
    }, root)

    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px)', () => {
      const cards = gsap.utils.toArray('[data-stack-card]', root)
      const stickyTopOf = (el, idx) => {
        const v = parseFloat(window.getComputedStyle(el).top)
        return Number.isFinite(v) ? v : 84 + idx * 12
      }
      cards.forEach((card, i) => {
        const next = cards[i + 1]
        if (!next) return
        const inner = card.querySelector('[data-stack-inner]')
        const tl = gsap.timeline({
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: () => `top top+=${stickyTopOf(next, i + 1)}`,
            scrub: true,
            onUpdate: (self) => {
              const isCovered = self.progress >= 0.92
              const wasCovered = coveredRef.current.has(card)
              if (isCovered === wasCovered) return
              if (isCovered) coveredRef.current.add(card)
              else coveredRef.current.delete(card)
              syncVisualActive(card)
            },
          },
        })
        tl.fromTo(card, { y: 0, scale: 1 }, { y: -8, scale: 0.97, duration: 1, immediateRender: false }, 0)
        if (inner) {
          tl.fromTo(inner, { opacity: 1 }, { opacity: 0.62, duration: 0.65, immediateRender: false }, 0.35)
        }
      })
    })

    const coveredSet = coveredRef.current
    return () => {
      coveredSet.clear()
      mm.revert()
      ctx.revert()
    }
  }, [reduced])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cards = [...root.querySelectorAll('[data-stack-card]')]
    const inViewSet = inViewRef.current
    if (typeof IntersectionObserver === 'undefined') {
      cards.forEach((c) => {
        inViewSet.add(c)
        syncVisualActive(c)
      })
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inViewSet.add(entry.target)
          else inViewSet.delete(entry.target)
          syncVisualActive(entry.target)
        })
      },
      { threshold: 0.08 },
    )
    cards.forEach((c) => observer.observe(c))
    return () => {
      observer.disconnect()
      inViewSet.clear()
    }
  }, [])

  return (
    <section
      id="projects"
      ref={rootRef}
      aria-labelledby="projects-heading"
      className={
        morphLead
          ? 'relative z-10 -mt-[calc(100vh-84px)] scroll-mt-0'
          : 'border-t border-line'
      }
    >
      <div className={morphLead ? 'shell pb-[var(--space-section)] pt-0' : 'shell section'}>
        {morphLead ? (
          <h2 id="projects-heading" className="sr-only">
            Selected work.
          </h2>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
            <SectionHeading id="projects-heading" lines={['Selected', 'work.']} />
          </div>
        )}

        <div className={`${morphLead ? '' : 'mt-10'} flex flex-col gap-6 lg:gap-[42vh]`}>
          {projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} animated={!reduced} />
          ))}
        </div>
      </div>
    </section>
  )
}
