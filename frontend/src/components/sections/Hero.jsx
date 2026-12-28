import { useEffect, useRef } from 'react'
import { education, profile, projects, skillGroups } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'

/**
 * The one memorable element: a field of points — one per real project and
 * one per real skill/tool in data.js. At scroll 0 they are scattered across
 * the hero; as the sticky stage travels, project points sort themselves
 * into the dot slots of the project index below, and skill points settle
 * into a quiet grid. Points are decoration (aria-hidden); the index rows
 * are real links, so the sorted field stays keyboard-operable.
 */

const SKILL_POINTS = [...new Set(skillGroups.flatMap((g) => g.items))].map((label) => ({
  label,
  kind: 'skill',
}))

const POINTS = [
  ...projects.map((p) => ({ label: p.title, kind: 'project', id: p.id })),
  ...SKILL_POINTS,
]

// Deterministic scatter — same field on every load.
function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export default function Hero() {
  const reduced = useReducedMotion()
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const headRef = useRef(null)
  const hintRef = useRef(null)
  const tipRef = useRef(null)
  const hoverRef = useRef(-1)

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!track || !stage || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rand = seeded(20261228)
    const scatter = POINTS.map(() => ({ x: 0.05 + rand() * 0.9, y: 0.14 + rand() * 0.74, bulge: (rand() - 0.5) * 90 }))

    let W = 0
    let H = 0
    let targets = POINTS.map(() => ({ x: 0, y: 0 }))

    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = stage.clientWidth
      H = stage.clientHeight
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const stageRect = stage.getBoundingClientRect()
      const slotFor = (id) => {
        const el = stage.querySelector(`[data-project-dot="${id}"]`)
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: r.left - stageRect.left + r.width / 2, y: r.top - stageRect.top + r.height / 2 }
      }

      const skillIdx = POINTS.filter((p) => p.kind === 'skill')
      const wide = W >= 768
      const cols = wide ? 6 : 5
      const gx0 = wide ? W * 0.56 : W * 0.08
      const gx1 = wide ? W * 0.97 : W * 0.92
      const gy0 = wide ? H * 0.14 : H * 0.3
      const gy1 = wide ? H * 0.5 : H * 0.56
      let s = 0
      targets = POINTS.map((p) => {
        if (p.kind === 'project') return slotFor(p.id) ?? { x: W / 2, y: H * 0.8 }
        const col = s % cols
        const row = Math.floor(s / cols)
        const rows = Math.ceil(skillIdx.length / cols)
        s += 1
        return {
          x: gx0 + ((cols === 1 ? 0 : col / (cols - 1)) * (gx1 - gx0)),
          y: gy0 + ((rows === 1 ? 0 : row / (rows - 1)) * (gy1 - gy0)),
        }
      })
    }

    const progress = () => {
      if (reduced) return 1
      const r = track.getBoundingClientRect()
      const total = r.height - window.innerHeight
      return total > 0 ? clamp01(-r.top / total) : 0
    }

    const draw = () => {
      if (!W || !H) return
      const p = progress()
      ctx.clearRect(0, 0, W, H)

      // Headline yields to the index as the field sorts, then leaves the
      // tab order entirely (invisible links must not stay focusable).
      // Reduced motion: field is pre-sorted and the headline stays put.
      const fade = reduced ? 0 : clamp01((p - 0.12) / 0.5)
      if (headRef.current) {
        headRef.current.style.opacity = String(1 - fade)
        headRef.current.style.transform = `translateY(${-36 * fade}px)`
        headRef.current.style.visibility = fade >= 1 ? 'hidden' : 'visible'
        headRef.current.style.pointerEvents = fade >= 0.5 ? 'none' : 'auto'
      }
      if (hintRef.current) hintRef.current.style.opacity = String(clamp01(1 - p * 1.6))

      POINTS.forEach((point, i) => {
        const delay = point.kind === 'project' ? 0.18 + i * 0.07 : 0.05 + (i / POINTS.length) * 0.4
        const t = easeInOut(clamp01((p - delay) / (1 - delay || 1)))
        const sPos = scatter[i]
        const sx = sPos.x * W
        const sy = sPos.y * H
        const tx = targets[i].x
        const ty = targets[i].y
        const bulge = Math.sin(t * Math.PI) * sPos.bulge
        const x = sx + (tx - sx) * t + bulge * (1 - t)
        const y = sy + (ty - sy) * t - Math.abs(bulge) * 0.4 * Math.sin(t * Math.PI)
        point._x = x
        point._y = y

        const isProject = point.kind === 'project'
        const hot = hoverRef.current === i
        ctx.beginPath()
        ctx.arc(x, y, isProject ? (hot ? 9 : 7) : hot ? 5 : 3.2, 0, Math.PI * 2)
        ctx.fillStyle = isProject ? '#1F3FD1' : '#0a0a0a'
        ctx.globalAlpha = isProject ? 1 : 0.55 + t * 0.3
        ctx.fill()
        if (hot) {
          ctx.beginPath()
          ctx.arc(x, y, isProject ? 14 : 10, 0, Math.PI * 2)
          ctx.strokeStyle = '#1F3FD1'
          ctx.globalAlpha = 0.7
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      })
    }

    let raf = 0
    const loop = () => {
      const r = track.getBoundingClientRect()
      if (r.bottom > 0 && r.top < window.innerHeight) draw()
      raf = window.requestAnimationFrame(loop)
    }

    const onResize = () => {
      measure()
      draw()
    }
    const onPointer = (e) => {
      const tip = tipRef.current
      if (!tip || reduced) return
      const r = stage.getBoundingClientRect()
      const mx = e.clientX - r.left
      const my = e.clientY - r.top
      let best = -1
      let bestD = 22
      POINTS.forEach((point, i) => {
        if (point._x == null) return
        const d = Math.hypot(point._x - mx, point._y - my)
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
      hoverRef.current = best
      if (best >= 0) {
        tip.textContent = POINTS[best].label
        tip.style.opacity = '1'
        tip.style.transform = `translate(${POINTS[best]._x + 12}px, ${POINTS[best]._y - 10}px)`
      } else {
        tip.style.opacity = '0'
      }
      draw()
    }
    const onLeave = () => {
      hoverRef.current = -1
      if (tipRef.current) tipRef.current.style.opacity = '0'
      draw()
    }

    measure()
    draw()
    if (!reduced) raf = window.requestAnimationFrame(loop)
    window.addEventListener('resize', onResize)
    stage.addEventListener('pointermove', onPointer)
    stage.addEventListener('pointerleave', onLeave)
    const fontsReady = document.fonts?.ready?.then(onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      stage.removeEventListener('pointermove', onPointer)
      stage.removeEventListener('pointerleave', onLeave)
      fontsReady?.catch(() => {})
    }
  }, [reduced])

  return (
    <section
      id="top"
      ref={trackRef}
      className={`relative ${reduced ? 'h-[100svh]' : 'h-[260svh]'}`}
      aria-labelledby="hero-heading"
    >
      <div ref={stageRef} className="sticky top-0 flex h-[100svh] flex-col overflow-hidden bg-paper">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 z-0" />
        <div
          ref={tipRef}
          aria-hidden="true"
          className="mono pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap bg-ink px-2 py-1 text-paper opacity-0 transition-opacity duration-150"
        />

        <div className="shell relative z-10 flex flex-1 flex-col justify-center pt-24 md:pt-20">
          <div ref={headRef} className="max-w-[62rem] will-change-transform">
            <p className="eyebrow">
              {profile.name} · {profile.location}
            </p>
            <h1
              id="hero-heading"
              className="display mt-5 text-[clamp(2.6rem,7.2vw,6.25rem)] text-ink md:mt-7"
            >
              A data scientist
              <br />
              who ships <span className="text-cobalt">web apps</span>.
            </h1>
            <p className="mt-5 max-w-[58ch] text-pretty text-base leading-relaxed text-ink-muted md:mt-6 md:text-lg">
              {profile.summaryShort} {profile.degreeShort} at {profile.university} — CGPA{' '}
              {education.cgpa}.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 md:mt-8">
              <a
                href="#projects"
                className="group inline-flex items-center gap-3 bg-ink px-5 py-3 text-sm font-medium text-paper transition-colors duration-300 hover:bg-cobalt md:px-6"
              >
                View selected work
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                  ↓
                </span>
              </a>
              <a
                href={profile.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-3 border border-ink px-5 py-3 text-sm text-ink transition-colors duration-300 hover:border-cobalt hover:text-cobalt md:px-6"
              >
                Résumé
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
            <p className="mono mt-6 text-ink-dim md:mt-8">
              {profile.degreeShort} · CGPA {education.cgpa} · {profile.location}
            </p>
          </div>
          <p ref={hintRef} className="mono mt-10 text-ink-dim" aria-hidden="true">
            Scroll — every point is a project or a skill ↓
          </p>
        </div>

        <div className="shell relative z-10 pb-6 md:pb-8">
          <div className="rule-cobalt" aria-hidden="true" />
          <p className="mono flex items-center justify-between py-3 text-ink-muted">
            <span>Project index</span>
            <span>
              {projects.length} projects · {SKILL_POINTS.length} skills in the field
            </span>
          </p>
          <ul className="border-t border-line">
            {projects.map((project, i) => (
              <li key={project.id} className="border-b border-line">
                <a
                  href={`#project-${project.id}`}
                  className="group grid grid-cols-[1.5rem_2rem_minmax(0,1fr)_auto] items-center gap-x-3 py-3 transition-colors duration-200 hover:bg-surface sm:grid-cols-[1.5rem_2.5rem_minmax(0,1fr)_auto_auto] md:py-4"
                >
                  <span
                    data-project-dot={project.id}
                    aria-hidden="true"
                    className="block h-3 w-3 rounded-full border border-line-strong transition-colors duration-200 group-hover:border-cobalt"
                  />
                  <span className="mono text-ink-dim group-hover:text-cobalt">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="display block truncate text-[clamp(1.25rem,3vw,2rem)] leading-none text-ink transition-colors duration-200 group-hover:text-cobalt">
                      {project.title}
                    </span>
                    <span className="mono mt-1 hidden text-ink-muted sm:block">{project.subtitle}</span>
                  </span>
                  <span className="mono hidden text-ink-muted sm:block">{project.year}</span>
                  <span
                    aria-hidden="true"
                    className="text-ink-muted transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-cobalt"
                  >
                    ↓
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="sr-only">
        The hero field contains one point for each of the {projects.length} listed projects and
        each of the {SKILL_POINTS.length} skills named in the skills section. Scrolling sorts the
        project points into the index above; every project is also listed in full below.
      </p>
    </section>
  )
}
