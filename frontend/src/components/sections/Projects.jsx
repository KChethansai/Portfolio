import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { projects } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'
import { DUR_LINE, EASE, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import ProjectCard from '@/components/fx/ProjectCard'

export default function Projects() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return

    const ctx = gsap.context(() => {
      revealLines(root)

      const reveal = root.querySelector('[data-pnl-reveal]')
      if (reveal) {
        gsap.fromTo(
          reveal,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: '0px 0px',
            duration: DUR_LINE,
            ease: EASE,
            scrollTrigger: { trigger: '[data-stack-card]', start: 'top 78%', once: true },
          },
        )
      }
    }, root)

    // Desktop stack: each card scales/dims as the next slides over it.
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px)', () => {
      const cards = gsap.utils.toArray('[data-stack-card]', root)
      cards.forEach((card, i) => {
        const next = cards[i + 1]
        if (!next) return
        gsap.to(card, {
          scale: 0.94,
          opacity: 0.45,
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: 'top top+=180',
            scrub: true,
          },
        })
      })
    })

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [reduced])

  return (
    <section id="projects" ref={rootRef} aria-labelledby="projects-heading" className="border-t border-line">
      <div className="shell section">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <SectionHeading id="projects-heading" lines={['Selected', 'work.']} />
        </div>

        <div className="mt-10 flex flex-col gap-6 lg:gap-[14vh]">
          {projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} animated={!reduced} />
          ))}
        </div>
      </div>
    </section>
  )
}
