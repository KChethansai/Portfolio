import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { education, facts } from '@/lib/data'

// 32 words, every fact already in data.js — nothing invented.
const STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

const WORDS = STATEMENT.split(' ')

export default function About() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      revealLines(root)
      revealFades(root)
      // Effect 3: words brighten one by one as the statement scrolls through.
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.06,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-statement]',
            start: 'top 78%',
            end: 'bottom 45%',
            scrub: true,
          },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="about" ref={rootRef} aria-labelledby="about-title" className="border-t border-line">
      <div className="shell section">
        <SectionHeading eyebrow="01 / About" id="about-title" lines={['About']} />

        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p
              data-statement
              className="display max-w-[24ch] text-[clamp(1.6rem,3.4vw,2.9rem)] leading-[1.18] tracking-[-0.02em] text-fg"
            >
              {WORDS.map((word, i) => (
                <span key={i} data-word className="inline-block will-change-[opacity]">
                  {word}
                  {i < WORDS.length - 1 ? '\u00A0' : ''}
                </span>
              ))}
            </p>
          </div>

          <div className="lg:col-span-5">
            <dl data-fade>
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="grid grid-cols-[6rem_1fr] gap-x-4 border-t border-line py-4 last:border-b"
                >
                  <dt className="mono pt-1 text-muted">{fact.label}</dt>
                  <dd>
                    <p className="text-base text-fg">{fact.value}</p>
                    <p className="mono mt-1 text-muted">{fact.meta}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <p data-fade className="mono mt-6 text-muted">
              {education.degree} · {education.field} · {education.years}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
