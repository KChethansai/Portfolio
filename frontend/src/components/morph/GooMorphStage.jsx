import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { facts, profile, projects } from '@/lib/data'

const HERO_LINES = ['I build full-stack apps', 'and ML tools —', 'from idea to deployment.']
const ABOUT_STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const SCENE_COUNT = 3 // Part 1: Hero (0) -> About (1) -> Projects (2)
const TRANSITIONS = SCENE_COUNT - 1

function computeLayouts(W, H) {
  const w = Math.min(W * 0.9, 1160)
  const x = (W - w) / 2
  const g = 24
  const R = (lx, ly, lw, lh, lr) => ({ x: lx, y: ly, w: lw, h: lh, r: lr })

  // Scene 0: Hero — 1 slab (all 4 plates coincide)
  const s0 = [R(x, H * 0.16, w, H * 0.68, 4)]

  // Scene 1: About — 1 rounded panel (all 4 plates coincide)
  const aw = Math.min(w * 0.86, 1020)
  const ah = Math.max(360, H * 0.58)
  const s1 = [R((W - aw) / 2, (H - ah) / 2 + H * 0.02, aw, ah, 36)]

  // Scene 2: Projects — 3 staggered cards (plate 3 coincides with plate 2)
  const cw = (w - 2 * g) / 3
  const ch = Math.max(380, H * 0.56)
  const baseY = (H - ch) / 2 - H * 0.01
  const s2 = [0, 1, 2].map((i) => R(x + i * (cw + g), baseY + (i - 1) * H * 0.032, cw, ch, 20))

  return [s0, s1, s2]
}

/**
 * Persistent 4-plate liquid goo morph stage (React port of morph-reference.html).
 *
 * - Exact same 4 DOM plate elements live from Hero through Projects.
 * - SVG goo filter (#goo-f) turns ON strictly while moving and OFF at rest.
 * - Per plate: 0.05 stagger; x leads, y follows, size trails; mid shrink & round.
 * - Scroll cadence: hold 20%, morph 60%, hold 20%; smoothing 1 - exp(-9 * dt).
 * - Text: old text hits 0 before new text appears; 28px slide + staggered fade.
 * - One scroll loop (existing GSAP ticker + Lenis). Zero React state per frame.
 */
export default function GooMorphStage() {
  const trackRef = useRef(null)
  const gooRef = useRef(null)
  const textRef = useRef(null)
  const plateRefs = useRef([null, null, null, null])
  const boxRefs = useRef([[], [], []])
  const anchorRefs = useRef([null, null, null])

  useEffect(() => {
    const track = trackRef.current
    const goo = gooRef.current
    const textLayer = textRef.current
    const plates = plateRefs.current.slice()
    const boxes = boxRefs.current.map((row) => row.slice())
    const anchors = anchorRefs.current.slice()

    if (!track || !goo || !textLayer || plates.some((p) => !p)) return

    let layouts = []
    let W = 0
    let H = 0
    let cur = null
    let lastTime = performance.now()
    let prevFilter = ''
    let activeScene = -1

    const measure = () => {
      W = textLayer.clientWidth || window.innerWidth
      H = textLayer.clientHeight || window.innerHeight
      layouts = computeLayouts(W, H)

      // Match each resting text box EXACTLY to its resting plate rectangle (0px diff).
      boxes.forEach((row, s) => {
        row.forEach((b, i) => {
          if (!b) return
          const r = layouts[s][i]
          b.style.left = `${r.x}px`
          b.style.top = `${r.y}px`
          b.style.width = `${r.w}px`
          b.style.height = `${r.h}px`
        })
      })

      // Position menu anchors at exact resting scroll offsets inside the track.
      const scrollMax = Math.max(1, track.offsetHeight - H)
      anchors.forEach((a, s) => {
        if (!a) return
        const targetY = Math.round((s / TRANSITIONS) * scrollMax)
        a.style.top = `${targetY}px`
      })
    }

    const syncA11y = (s, isResting, b, v) => {
      const interactable = v > 0.65 && (isResting || s === activeScene)
      if (v <= 0.004) {
        b.style.visibility = 'hidden'
        b.setAttribute('inert', '')
        b.setAttribute('aria-hidden', 'true')
        b.style.pointerEvents = 'none'
      } else {
        b.style.visibility = 'visible'
        if (interactable) {
          b.removeAttribute('inert')
          b.removeAttribute('aria-hidden')
          b.style.pointerEvents = 'auto'
        } else {
          b.setAttribute('inert', '')
          b.setAttribute('aria-hidden', 'true')
          b.style.pointerEvents = 'none'
        }
      }
    }

    const draw = (p) => {
      const n = TRANSITIONS
      const a = Math.min(n - 1, Math.floor(p * n))
      const local = p * n - a
      const t = clamp01((local - 0.2) / 0.6)
      const moving = t > 0 && t < 1
      activeScene = t < 0.5 ? a : a + 1

      // SVG goo filter ON strictly while moving (desktop >= 1024px), OFF at rest.
      const nextFilter = moving && W >= 1024 ? 'url(#goo-f)' : 'none'
      if (nextFilter !== prevFilter) {
        goo.style.filter = nextFilter
        prevFilter = nextFilter
      }

      // Move & shape the exact same 4 persistent plates.
      for (let i = 0; i < 4; i++) {
        const el = plates[i]
        const A = layouts[a][Math.min(i, layouts[a].length - 1)]
        const B = layouts[a + 1][Math.min(i, layouts[a + 1].length - 1)]
        const k = clamp01((t - i * 0.05) / 0.85)
        const ex = ease(clamp01(k * 1.15))
        const ey = ease(k)
        const es = ease(clamp01((k - 0.08) / 0.92))
        const mid = Math.sin(Math.PI * k)
        const w = lerp(A.w, B.w, es) * (1 - 0.14 * mid)
        const h = lerp(A.h, B.h, es) * (1 - 0.22 * mid)
        const x = lerp(A.x + A.w / 2, B.x + B.w / 2, ex) - w / 2
        const y = lerp(A.y + A.h / 2, B.y + B.h / 2, ey) - h / 2
        const r = Math.min(lerp(A.r, B.r, es) + 60 * mid, h / 2, w / 2)

        el.style.width = `${w}px`
        el.style.height = `${h}px`
        el.style.transform = `translate3d(${x}px,${y}px,0)`
        el.style.borderRadius = `${r}px`
      }

      // Staggered line slides (28px) + strict non-overlapping fade clearance.
      boxes.forEach((row, s) => {
        row.forEach((b, i) => {
          if (!b) return
          const d = i * 0.04
          const v =
            s === a
              ? 1 - clamp01((t - d) / 0.22)
              : s === a + 1
                ? clamp01((t - 0.74 - d) / 0.18)
                : 0
          syncA11y(s, !moving, b, v)
          const children = b.children
          for (let j = 0; j < children.length; j++) {
            const c = children[j]
            const q = ease(clamp01(v * 1.3 - j * 0.3))
            c.style.opacity = `${q}`
            c.style.transform = `translate3d(0,${(1 - q) * (s === a ? -28 : 28)}px,0)`
          }
        })
      })
    }

    const getTarget = () => {
      const top = track.getBoundingClientRect().top
      const scrollMax = Math.max(1, track.offsetHeight - H)
      return clamp01(-top / scrollMax)
    }

    const tick = () => {
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const target = getTarget()
      const alpha = 1 - Math.exp(-9 * dt)
      const next = cur === null ? target : cur + (target - cur) * alpha
      if (cur === null || Math.abs(next - cur) > 1e-6) {
        cur = Math.abs(target - next) < 1e-5 ? target : next
        draw(cur)
      }
    }

    const onResize = () => {
      measure()
      cur = null
      tick()
    }

    measure()
    tick()
    gsap.ticker.add(tick)
    window.addEventListener('resize', onResize)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const go = (e, href) => {
    e.preventDefault()
    scrollTo(href)
  }

  const registerBox = (sceneIdx, itemIdx) => (node) => {
    boxRefs.current[sceneIdx][itemIdx] = node
  }

  return (
    <div ref={trackRef} id="goo-track" className="relative h-[500vh] w-full bg-bg">
      {/* Zero-size SVG filter definition — exact reference values. */}
      <svg width="0" height="0" aria-hidden="true" className="pointer-events-none absolute">
        <filter id="goo-f" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="12" />
          <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 26 -11" />
        </filter>
      </svg>

      {/* Resting menu anchors — scrollTo detects data-morph-anchor (offset 0). */}
      <div ref={(el) => { anchorRefs.current[0] = el }} id="top" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />
      <div ref={(el) => { anchorRefs.current[1] = el }} id="about" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />
      <div ref={(el) => { anchorRefs.current[2] = el }} id="projects" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />

      <div className="sticky top-0 h-[100vh] w-full overflow-hidden">
        {/* Persistent 4-plate goo layer — NEVER unmounted or swapped. */}
        <div ref={gooRef} className="absolute inset-0">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              ref={(el) => {
                plateRefs.current[i] = el
              }}
              className="goo-plate"
            />
          ))}
        </div>

        {/* Text layer aligned pixel-for-pixel to resting plate rectangles. */}
        <div ref={textRef} className="absolute inset-0">
          {/* Scene 0: Hero */}
          <section
            ref={registerBox(0, 0)}
            aria-labelledby="hero-heading"
            className="goo-box"
          >
            <h1
              id="hero-heading"
              className="display max-w-[18ch] text-[clamp(34px,min(6vw,9.5vh),88px)] leading-[0.98] tracking-[-0.035em] text-fg"
            >
              {HERO_LINES.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                onClick={(e) => go(e, '#projects')}
                className="group inline-flex items-center gap-3 bg-fg px-5 py-3 text-sm font-medium text-bg transition-colors duration-300 hover:bg-surface hover:text-fg md:px-6"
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
          </section>

          {/* Scene 1: About */}
          <section
            ref={registerBox(1, 0)}
            aria-labelledby="about-title"
            className="goo-box"
          >
            <h2 id="about-title" className="mono text-muted">
              About
            </h2>
            <p className="display mt-4 max-w-[30ch] text-[clamp(19px,min(2.3vw,3.6vh),36px)] leading-[1.18] tracking-[-0.02em] text-fg">
              {ABOUT_STATEMENT}
            </p>
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 lg:grid-cols-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="mono text-muted">{fact.label}</dt>
                  <dd className="mt-1.5 text-sm text-fg md:text-[0.95rem]">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Scene 2: Projects (3 cards — full bullets & P&L chart follow right below the hold) */}
          {projects.map((project, i) => (
            <article
              key={project.id}
              ref={registerBox(2, i)}
              aria-labelledby={`goo-proj-${project.id}`}
              className="goo-box justify-between"
            >
              <div>
                <p className="mono text-muted">
                  {project.role} / {project.dates}
                </p>
                <h2
                  id={`goo-proj-${project.id}`}
                  className="display mt-4 text-[clamp(22px,min(2.6vw,4.4vh),40px)] leading-[1.04] tracking-[-0.03em] text-fg"
                >
                  {project.title}
                </h2>
              </div>
              <p className="mt-4 max-w-[32ch] text-sm leading-relaxed text-muted md:text-[0.95rem]">
                {project.summary}
              </p>
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
                <div>
                  <p className="display text-[clamp(28px,min(3.2vw,4.8vh),44px)] leading-[0.88] text-fg">
                    {project.metric.value}
                  </p>
                  <p className="mono mt-1.5 text-muted">{project.metric.label}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  {project.links.website && (
                    <a
                      href={project.links.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View live — ${project.title}`}
                      className="link-line mono text-fg"
                    >
                      Live ↗<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  {project.links.github && (
                    <a
                      href={project.links.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`GitHub — ${project.title}`}
                      className="link-line mono text-fg"
                    >
                      GitHub ↗<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
