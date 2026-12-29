import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { skillGroups } from '@/lib/data'

export default function Skills() {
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
    <section id="skills" ref={rootRef} aria-labelledby="skills-title" className="border-t border-line">
      <div className="shell section">
        <SectionHeading id="skills-title" lines={['Skills']} />

        <div className="mt-12 grid gap-6 md:mt-16 md:grid-cols-2">
          {skillGroups.map((group) => (
            <div
              key={group.id}
              data-skill-group
              className="border border-line bg-surface p-5 sm:p-6"
            >
              <h3 className="mono text-muted">{group.title}</h3>
              <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-2">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="border border-line px-3 py-1.5 text-sm text-fg transition-colors duration-300 hover:border-fg"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
