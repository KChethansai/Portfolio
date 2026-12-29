import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { startScroll, stopScroll } from '@/lib/lenis'

const SESSION_KEY = 'portfolio_preloader_done'

const STEPS = [
  { verb: '$', text: 'git clone', target: 'chethan/portfolio' },
  { verb: '$', text: 'npm install', target: '' },
  { verb: 'build', text: 'MarketForge', target: '' },
  { verb: 'build', text: 'Kanvora', target: '' },
  { verb: 'build', text: 'MediCheck', target: '' },
  { verb: 'deploy', text: 'ready', target: '' },
]

function shouldShowPreloader() {
  if (typeof window === 'undefined') return false
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    return window.sessionStorage.getItem(SESSION_KEY) !== '1'
  } catch {
    return false
  }
}

function markDone() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    // Ignore storage errors (private browsing / restricted context).
  }
}

/**
 * Developer-themed code-window preloader ("building my portfolio").
 * - Runs once per session, skipped under prefers-reduced-motion.
 * - Click or any key skips immediately.
 * - ~2.5s typical, waits for fonts, hard-capped at 4s.
 * - Window itself expands & dissolves straight into #121212 (zero fade-to-black).
 * - Always releases scroll lock in cleanup, even on error.
 */
export default function Preloader() {
  const [visible, setVisible] = useState(shouldShowPreloader)
  const rootRef = useRef(null)
  const winRef = useRef(null)
  const bodyRef = useRef(null)
  const progRef = useRef(null)
  const lineRefs = useRef([])
  const tickRefs = useRef([])

  useEffect(() => {
    if (!visible) return
    const root = rootRef.current
    const win = winRef.current
    const body = bodyRef.current
    const prog = progRef.current
    if (!root || !win || !body || !prog) {
      setVisible(false)
      return
    }

    let finished = false
    let fontsReady = false
    let sequenceDone = false
    let tl = null
    let exitTl = null
    let capTimer = 0

    const unlock = () => {
      try {
        document.documentElement.classList.remove('no-scroll')
        startScroll()
      } catch {
        // Ensure cleanup never throws.
      }
    }

    const clearHero = () => {
      const hh = document.getElementById('hero-heading')
      const hc = document.querySelector('#cm-text .cm-sub, [data-hero-fade]')
      if (hh) gsap.set(hh, { clearProps: 'transform,opacity' })
      if (hc) gsap.set(hc, { clearProps: 'transform,opacity' })
    }

    const complete = () => {
      if (finished) return
      finished = true
      window.clearTimeout(capTimer)
      clearHero()
      markDone()
      unlock()
      setVisible(false)
    }

    const runExit = () => {
      if (finished || exitTl) return
      window.clearTimeout(capTimer)
      const heroHeading = document.getElementById('hero-heading')
      const heroCtas = document.querySelector('#cm-text .cm-sub, [data-hero-fade]')
      const winChrome = win.firstElementChild
      exitTl = gsap.timeline({ onComplete: complete })
      exitTl
        .to([body, winChrome].filter(Boolean), { opacity: 0, y: -4, duration: 0.28, ease: 'power2.in' }, 0)
        // Morph the glass window itself outward into the Hero region & dissolve into #121212
        .to(
          win,
          {
            scaleX: Math.min(1.85, (window.innerWidth * 0.92) / (win.offsetWidth || 520)),
            scaleY: Math.min(1.75, (window.innerHeight * 0.72) / (win.offsetHeight || 280)),
            borderRadius: 4,
            borderColor: 'rgba(42, 42, 42, 0)',
            backgroundColor: 'rgba(18, 18, 18, 0)',
            duration: 0.7,
            ease: 'power3.inOut',
          },
          0.1,
        )
        .to(root, { backgroundColor: 'rgba(18, 18, 18, 0)', duration: 0.6, ease: 'power2.out' }, 0.16)
      // Static hero ([data-line-inner] present): Hero.jsx line/fade reveals
      // own the heading and CTAs — one reveal system per element. Morph hero:
      // this handoff is the only reveal, finished within 300 ms each.
      const staticHero = Boolean(heroHeading?.querySelector('[data-line-inner]'))
      if (heroHeading && !staticHero) {
        exitTl.fromTo(
          heroHeading,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' },
          0.26,
        )
      }
      if (heroCtas && !staticHero) {
        exitTl.fromTo(
          heroCtas,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.24, ease: 'power3.out' },
          0.34,
        )
      }
    }

    const maybeExit = () => {
      if (sequenceDone && fontsReady) runExit()
    }

    const skip = () => {
      if (finished) return
      tl?.kill()
      exitTl?.kill()
      complete()
    }

    try {
      stopScroll()
      document.documentElement.classList.add('no-scroll')

      // Hard cap: never stay longer than ~4.5 seconds even if fonts hang.
      capTimer = window.setTimeout(runExit, 4000)

      if (document.fonts?.ready) {
        document.fonts.ready.then(
          () => {
            fontsReady = true
            maybeExit()
          },
          () => {
            fontsReady = true
            maybeExit()
          },
        )
      } else {
        fontsReady = true
      }

      const lines = lineRefs.current.filter(Boolean)
      const ticks = tickRefs.current.filter(Boolean)
      gsap.set(lines, { opacity: 0, x: -6 })
      gsap.set(ticks, { opacity: 0, scale: 0.6 })
      gsap.set(prog, { scaleX: 0, transformOrigin: 'left center' })

      tl = gsap.timeline({
        onComplete: () => {
          sequenceDone = true
          maybeExit()
        },
      })

      // Total typing/resolve cadence: ~1.95s (+ ~0.9s morph exit = ~2.85s total).
      STEPS.forEach((_, i) => {
        const t = i * 0.3
        if (lines[i]) {
          tl.to(lines[i], { opacity: 1, x: 0, duration: 0.24, ease: 'power2.out' }, t)
        }
        if (ticks[i]) {
          tl.to(ticks[i], { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' }, t + 0.22)
        }
        tl.to(prog, { scaleX: (i + 1) / STEPS.length, duration: 0.3, ease: 'power2.out' }, t)
      })
    } catch {
      complete()
    }

    const onKey = (e) => {
      if (e.key === 'Tab') return
      skip()
    }
    window.addEventListener('keydown', onKey)
    root.addEventListener('click', skip)

    return () => {
      window.clearTimeout(capTimer)
      window.removeEventListener('keydown', onKey)
      root.removeEventListener('click', skip)
      tl?.kill()
      exitTl?.kill()
      clearHero()
      unlock()
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Building portfolio"
      className="fixed inset-0 z-[200] flex cursor-pointer items-center justify-center bg-[#121212] px-5"
    >
      <div
        ref={winRef}
        className="w-full max-w-[520px] overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A]"
        style={{ borderRadius: 12, willChange: 'transform, background-color, border-color, border-radius' }}
      >
        {/* Minimal glass title bar + 1px progress rule */}
        <div className="relative flex items-center justify-between border-b border-[#2A2A2A] px-4 py-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#3D3D3A]" />
            <span className="h-2 w-2 rounded-full bg-[#3D3D3A]" />
            <span className="h-2 w-2 rounded-full bg-[#3D3D3A]" />
          </div>
          <span className="font-mono text-[11px] tracking-[0.12em] text-[#9A9A96]">
            portfolio — build
          </span>
          <span className="w-8" aria-hidden="true" />
          <div
            ref={progRef}
            aria-hidden="true"
            className="absolute bottom-[-1px] left-0 right-0 h-px bg-[#9EB89F]"
          />
        </div>

        {/* Crisp monospace build lines */}
        <div ref={bodyRef} className="space-y-2.5 px-5 py-5 font-mono text-[12.5px] leading-relaxed sm:text-[13px]">
          {STEPS.map((step, i) => (
            <div
              key={`${step.verb}-${step.text}`}
              ref={(el) => {
                lineRefs.current[i] = el
              }}
              className="flex items-center justify-between gap-4"
            >
              <div className="truncate">
                <span className="mr-2 text-[#7DA0B8]">{step.verb}</span>
                <span className={step.verb === 'build' || step.verb === 'deploy' ? 'text-[#F2F2F0]' : 'text-[#9A9A96]'}>
                  {step.text}
                </span>
                {step.target && <span className="ml-2 text-[#F2F2F0]">{step.target}</span>}
              </div>
              <svg
                ref={(el) => {
                  tickRefs.current[i] = el
                }}
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M2.5 7.2L5.6 10.2L11.5 3.8"
                  stroke="#9EB89F"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
