import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollState } from '@/lib/scroll-state'
import { useReducedMotion } from '@/lib/performance'
import { createMarqueeState, marqueeStep } from '@/lib/marquee-motion'

// Words already used on the previous hero — no invented claims.
const WORDS = [
  'Full-stack MERN',
  'Machine learning',
  'Data science',
  'Real-time systems',
  'Cloud analytics',
]

/**
 * Effect 5: large marquee whose speed AND direction follow scrolling.
 * One GSAP-ticker loop reads the shared scroll state (written by Lenis) —
 * no React state, transform only. Reduced motion: static.
 */
export default function Marquee() {
  const rowRef = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const row = rowRef.current
    if (!row || reduced) return

    const state = createMarqueeState(row.scrollWidth / 2 || 1)

    const measure = () => {
      state.copyW = row.scrollWidth / 2 || 1
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(row)

    // Delta-time step (see lib/marquee-motion.js): identical movement
    // at 60/120/144Hz, smoothed direction and stop deceleration.
    const tick = (_time, deltaMs) => {
      marqueeStep(state, scrollState, deltaMs)
      row.style.transform = `translate3d(${state.x}px, 0, 0)`
    }

    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      ro?.disconnect()
      row.style.transform = ''
    }
  }, [reduced])

  return (
    <div data-marquee-chrome className="overflow-hidden border-y border-line py-5 md:py-7" aria-hidden="true">
      <div ref={rowRef} className="flex w-max items-baseline will-change-transform">
        {[0, 1].map((copy) => (
          <span key={copy} className="flex items-baseline">
            {WORDS.map((word, i) => (
              <span key={word} className="flex items-baseline">
                <span
                  className={`display whitespace-nowrap px-6 text-[clamp(2.4rem,6vw,5.5rem)] uppercase leading-none md:px-10 ${
                    i % 2 ? 'text-outline' : 'text-fg'
                  }`}
                >
                  {word}
                </span>
                <span className="text-muted">●</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}
