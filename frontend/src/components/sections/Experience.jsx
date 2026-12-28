import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { experience } from '@/lib/data'

const YEAR = (value) => Number(String(value ?? '').slice(0, 4))

function deriveSpan(items) {
  const years = items
    .flatMap((item) => [YEAR(item.start), YEAR(item.end)])
    .filter((year) => Number.isFinite(year) && year > 0)
  if (!years.length) return ''
  const from = Math.min(...years)
  const to = Math.max(...years)
  return from === to ? String(from) : `${from} – ${to}`
}

export default function Experience() {
  const reduced = useReducedMotion()
  const sectionRef = useRef(null)
  const range = deriveSpan(experience)
  const rolesLabel = `${experience.length} ${experience.length === 1 ? 'role' : 'roles'}`

  useEffect(() => {
    const root = sectionRef.current
    if (!root || reduced) return

    const ctx = gsap.context(() => {
      const rows = gsap.utils.toArray('[data-exp-row]', root)
      rows.forEach((row) => {
        const role = row.querySelectorAll('[data-exp-role]')
        const meta = row.querySelectorAll('[data-exp-meta]')
        const bullets = row.querySelectorAll('[data-exp-bullet]')

        gsap
          .timeline({
            defaults: { ease: 'expo.out' },
            scrollTrigger: { trigger: row, start: 'top 84%', once: true },
          })
          .fromTo(role, { yPercent: 112 }, { yPercent: 0, duration: 0.95 })
          .fromTo(
            meta,
            { y: 12, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6 },
            0.15,
          )
          .fromTo(
            bullets,
            { y: 16, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.055 },
            0.28,
          )
      })
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <section
      ref={sectionRef}
      id="experience"
      aria-labelledby="experience-heading"
      className="relative border-t border-line"
    >
      <div className="shell py-[clamp(5rem,10vw,9rem)]">
        <header className="grid gap-7 pb-10 md:grid-cols-12 md:items-end md:gap-8 md:pb-14">
          <div className="md:col-span-8">
            <p className="eyebrow">05 / Experience</p>
            <h2
              id="experience-heading"
              className="display mt-5 uppercase text-[clamp(2.75rem,8vw,6rem)] tracking-[-0.04em]"
            >
              Experience
            </h2>
          </div>
          <div className="md:col-span-4 md:text-right">
            <p className="mono text-ink-dim">
              {rolesLabel}
              {range ? ` · ${range}` : ''}
            </p>
          </div>
        </header>

        <div className="border-b border-line">
          {experience.map((item, index) => {
            const anchor = index === 0
            const ordinal = String(index + 1).padStart(2, '0')

            return (
              <article
                key={item.id}
                data-exp-row
                aria-labelledby={`${item.id}-role`}
                className="group border-t border-line transition-colors duration-300 hover:bg-surface"
              >
                <div
                  className={`grid gap-6 md:grid-cols-12 md:gap-8 ${
                    anchor ? 'py-12 md:py-20' : 'py-10 md:py-14'
                  }`}
                >
                  <div
                    data-exp-meta
                    className="flex items-baseline justify-between gap-4 md:col-span-3 md:block md:pr-8"
                  >
                    <span
                      aria-hidden="true"
                      className="block select-none font-display text-[clamp(1.75rem,4.4vw,3.25rem)] leading-none text-transparent [-webkit-text-stroke:1px_var(--line-strong)] transition-colors duration-300 group-hover:[-webkit-text-stroke:1px_var(--cobalt)]"
                    >
                      {ordinal}
                    </span>
                    <div className="text-right md:mt-7 md:text-left">
                      <p className="mono text-ink-muted">{item.dates}</p>
                      <p className="mono mt-2 text-ink-dim">{item.location}</p>
                    </div>
                  </div>

                  <div className="relative md:col-span-9 md:border-l md:border-line md:pl-8 lg:pl-12">
                    <span
                      aria-hidden="true"
                      className="absolute -left-px top-0 hidden h-6 w-px bg-acid md:block"
                    />

                    <h3 id={`${item.id}-role`}>
                      <span className="block overflow-hidden pb-[0.08em]">
                        <span
                          data-exp-role
                          className="block font-display text-[clamp(1.75rem,4.2vw,3rem)] leading-[1.02] tracking-[-0.03em] text-ink"
                        >
                          {item.role}
                        </span>
                      </span>
                    </h3>

                    <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-[0.95rem] text-ink-muted transition-colors duration-300 group-hover:text-ink md:text-base">
                        {item.company}
                      </span>
                      <span aria-hidden="true" className="h-3 w-px bg-line-strong" />
                      <span className="mono text-ink-dim">{item.type}</span>
                    </p>

                    <ul className="mt-6 max-w-[64ch] space-y-3 md:mt-8 md:space-y-3.5">
                      {item.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          data-exp-bullet
                          className="flex gap-3.5 text-[0.95rem] leading-relaxed text-ink-muted md:text-base"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[0.72em] h-px w-3 flex-none bg-acid/60 transition-colors duration-300 group-hover:bg-acid"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-line pt-4 md:mt-9">
                      <span className="mono text-ink-dim">Stack</span>
                      <p className="font-mono text-[0.72rem] leading-relaxed text-ink-muted">
                        {item.tech.join(' / ')}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
