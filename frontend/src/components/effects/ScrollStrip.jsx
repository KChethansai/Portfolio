import { useEffect, useRef } from 'react'
import { useReducedMotion } from '@/lib/performance'

// Words already used on the previous hero — no invented claims.
const WORDS = [
  'Full-stack MERN',
  'Machine learning',
  'Data science',
  'Real-time systems',
  'Cloud analytics',
]

const COPIES = [0, 1, 2]

/**
 * Scroll-linked strip (technique borrowed from the "scroll marquee" prompt,
 * applied to text only): the row translates with scroll position, set
 * directly on refs from a passive listener — no React state per frame.
 * Under reduced motion it stays put.
 */
export default function ScrollStrip() {
  const stripRef = useRef(null)
  const rowRef = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const strip = stripRef.current
    const row = rowRef.current
    if (!strip || !row || reduced) return

    let raf = 0
    const update = () => {
      raf = 0
      const rect = strip.getBoundingClientRect()
      const entered = window.innerHeight - rect.top
      const offset = -Math.max(0, entered) * 0.22
      row.style.transform = `translate3d(${offset}px, 0, 0)`
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduced])

  return (
    <div ref={stripRef} className="overflow-hidden bg-ink py-4 text-paper" aria-hidden="true">
      <div ref={rowRef} className="flex w-max items-baseline gap-10 pr-10 will-change-transform">
        {COPIES.map((copy) => (
          <span key={copy} className="flex items-baseline gap-10">
            {WORDS.map((word, i) => (
              <span key={word} className="flex items-baseline gap-10">
                <span className="display whitespace-nowrap text-[clamp(1.15rem,2.4vw,2rem)] uppercase leading-none">
                  {word}
                </span>
                <span className={i % 2 ? 'text-paper/50' : 'text-cobalt'}>●</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}
