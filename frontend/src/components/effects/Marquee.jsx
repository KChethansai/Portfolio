import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollState } from '@/lib/scroll-state'
import { useReducedMotion } from '@/lib/performance'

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

    let x = 0
    let dir = 1
    let copyW = row.scrollWidth / 2 || 1

    const measure = () => {
      copyW = row.scrollWidth / 2 || 1
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(row)

    const tick = () => {
      const vel = Math.abs(scrollState.velocity)
      if (vel > 0.4) {
        // Ease direction toward the scroll direction while scrolling.
        dir += (scrollState.direction - dir) * 0.08
      } else {
        dir += (1 - dir) * 0.03
      }
      const speed = 1.1 + Math.min(vel * 2.2, 16)
      x -= speed * dir
      if (copyW > 0) {
        while (x <= -copyW) x += copyW
        while (x > 0) x -= copyW
      }
      row.style.transform = `translate3d(${x}px, 0, 0)`
    }

    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      ro?.disconnect()
      row.style.transform = ''
    }
  }, [reduced])

  return (
    <div data-marquee className="overflow-hidden border-y border-line py-5 md:py-7" aria-hidden="true">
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
