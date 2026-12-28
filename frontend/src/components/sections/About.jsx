import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { facts } from '@/lib/data'

// 32 words, every fact already in data.js — nothing invented.
const STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

export default function About() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      revealLines(root)
      revealFades(root)
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="about" ref={rootRef} aria-labelledby="about-title" className="border-t border-line">
      <div className="shell section">
        <SectionHeading id="about-title" lines={['About']} />

        {/* Real About statement panel: Morph 1 lands here from the Hero pill,
            and Morph 2 splits this panel into three horizontal bars. */}
        <div
          id="about-statement-panel"
          data-about-morph-target
          className="mt-12 border border-line bg-surface p-6 sm:p-8 lg:mt-16 lg:p-12"
        >
          <p
            data-about-statement-text
            className="display max-w-[32ch] text-[clamp(1.55rem,3vw,2.65rem)] leading-[1.2] tracking-[-0.02em] text-fg"
          >
            {STATEMENT}
          </p>
        </div>

        <dl data-fade className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="border-t border-line py-4">
              <dt className="mono text-muted">{fact.label}</dt>
              <dd className="mt-2">
                <p className="text-base text-fg">{fact.value}</p>
                {fact.meta && <p className="mono mt-1 text-muted">{fact.meta}</p>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
