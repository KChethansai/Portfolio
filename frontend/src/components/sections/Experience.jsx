import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { experience } from '@/lib/data'

export default function Experience() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const ctx = gsap.context(() => {
      revealLines(root)
      // No [data-fade] on articles: the morph seam owns their opacity in
      // morph mode and the role line-reveal owns the heading — one reveal
      // system per element (a fade here held articles at opacity 0 while
      // the seam was already running).
      revealFades(root)
      // Effect 6: the rail draws itself (scaleY scrub) as entries pass.
      gsap.fromTo(
        '[data-timeline-progress]',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          transformOrigin: 'top',
          scrollTrigger: {
            trigger: '[data-timeline]',
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: true,
          },
        },
      )
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section id="experience" ref={rootRef} aria-labelledby="experience-heading" className="border-t border-line">
      <div className="shell section">
        <SectionHeading id="experience-heading" lines={['Experience']} />

        <div data-timeline className="relative mt-14 md:mt-20">
          {/* Rail: track + drawn progress (transform only). */}
          <div data-timeline-rail aria-hidden="true" className="absolute bottom-0 left-[5px] top-0 w-px bg-line md:left-[7px]" />
          <div
            aria-hidden="true"
            data-timeline-progress
            className="absolute bottom-0 left-[5px] top-0 w-px origin-top bg-fg md:left-[7px]"
          />

          <div className="flex flex-col">
            {experience.map((item) => (
              <article
                key={item.id}
                aria-labelledby={`${item.id}-role`}
                className="relative py-10 pl-10 first:pt-2 md:py-14 md:pl-16"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-12 h-[11px] w-[11px] rounded-full border border-line-strong bg-bg md:left-[2px] md:top-16"
                />
                <p className="mono text-muted">
                  {item.dates} · {item.location}
                </p>
                <h3
                  id={`${item.id}-role`}
                  data-lines
                  className="display t-h3 mt-4 max-w-[16ch] text-fg"
                >
                  <span className="lm">
                    <span data-line-inner className="li">
                      {item.role}
                    </span>
                  </span>
                </h3>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-fg">{item.company}</span>
                  <span aria-hidden="true" className="h-3 w-px bg-line-strong" />
                  <span className="mono text-muted">{item.type}</span>
                </p>
                <ul className="mt-6 max-w-[56ch] space-y-2.5">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="text-[0.95rem] leading-relaxed text-muted md:text-base">
                      {bullet}
                    </li>
                  ))}
                </ul>
                <p className="mono mt-6 text-muted">{item.tech.join(' · ')}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
