import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { skillGroups } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'

// Icons verified in /public/icons. A file is only rendered when the exact tool
// name also appears in skillGroups, so the strip can never claim an extra skill.
const ICON_FILES = [
  ['bigquery', 'BigQuery'],
  ['mongodb', 'MongoDB'],
  ['mysql', 'MySQL'],
  ['supabase', 'Supabase'],
  ['react', 'React'],
  ['nodejs', 'Node.js'],
  ['express', 'Express'],
  ['fastapi', 'FastAPI'],
  ['tailwind', 'Tailwind CSS'],
  ['javascript', 'JavaScript'],
  ['python', 'Python'],
  ['cpp', 'C++'],
  ['csharp', 'C#'],
  ['java', 'Java'],
  ['git', 'Git'],
  ['github', 'GitHub'],
  ['gitlab', 'GitLab'],
  ['docker', 'Docker'],
  ['linux', 'Linux'],
  ['postman', 'Postman'],
  ['godot', 'Godot'],
]

const ALL_ITEMS = new Set(skillGroups.flatMap((group) => group.items))
const TOOL_ICONS = ICON_FILES.filter(([, name]) => ALL_ITEMS.has(name))
const TOTAL_ITEMS = skillGroups.reduce((total, group) => total + group.items.length, 0)
const pad = (value) => String(value).padStart(2, '0')

export default function Skills() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const targets = root.querySelectorAll('[data-skill-anim]')

    if (reduced) {
      gsap.set(targets, { autoAlpha: 1, y: 0 })
      return
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { y: 24, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.8,
          stagger: 0.07,
          ease: 'expo.out',
          scrollTrigger: { trigger: root, start: 'top 76%', once: true },
        },
      )
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <section
      ref={rootRef}
      id="skills"
      aria-labelledby="skills-title"
      className="relative border-t border-line"
    >
      <div className="shell py-[clamp(5rem,10vw,9rem)]">
        <header className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-12">
          <div data-skill-anim>
            <p className="eyebrow">03 / Skills</p>
            <h2
              id="skills-title"
              className="display mt-5 text-[clamp(2.9rem,8.5vw,6.5rem)] text-ink"
            >
              Capabilities
            </h2>
          </div>

          <div
            data-skill-anim
            className="flex items-end justify-between gap-6 border-t border-line pt-4 md:flex-col md:items-end md:gap-3 md:border-t-0 md:pb-2 md:pt-0 md:text-right"
          >
            <p className="mono text-ink">
              {skillGroups.length} groups <span className="text-ink-dim">·</span>{' '}
              {TOTAL_ITEMS} tools
            </p>
            <p className="mono text-ink-muted">Source · résumé</p>
          </div>
        </header>

        <ul className="mt-12 border-b border-line md:mt-16">
          {skillGroups.map((group, index) => (
            <li
              key={group.id}
              data-skill-anim
              className="group -mx-3 border-t border-line px-3 transition-colors duration-300 hover:bg-surface sm:-mx-4 sm:px-4"
            >
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-4 py-6 md:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1.05fr)] md:gap-x-8 md:py-8">
                <span
                  aria-hidden="true"
                  className="mono mt-1 flex h-8 w-8 items-center justify-center border border-line-strong text-ink-muted transition-colors duration-300 group-hover:border-acid/60 group-hover:text-acid md:mt-0 md:h-9 md:w-9"
                >
                  {pad(index + 1)}
                </span>

                <div className="min-w-0">
                  <h3 className="font-display text-[clamp(1.4rem,4.6vw,2.2rem)] font-medium leading-[1.02] tracking-[-0.03em] text-ink transition-colors duration-300 group-hover:text-acid">
                    {group.title}
                  </h3>
                  <p className="mono mt-2 text-ink-muted">{pad(group.items.length)} items</p>
                </div>

                <ul className="col-span-2 flex flex-wrap gap-y-1.5 md:col-span-1 md:col-start-3 md:row-start-1 md:justify-end md:pt-2">
                  {group.items.map((item, itemIndex) => (
                    <li key={item} className="flex items-baseline whitespace-nowrap">
                      <span className="font-mono text-[0.72rem] leading-6 tracking-[0.03em] text-ink-muted sm:text-[0.75rem]">
                        {item}
                      </span>
                      {itemIndex < group.items.length - 1 && (
                        <span aria-hidden="true" className="mx-2 text-acid/50">
                          /
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>

        <div data-skill-anim className="mt-14 md:mt-20">
          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <p className="mono text-ink">Tooling</p>
            <p className="mono text-ink-muted">{pad(TOOL_ICONS.length)} icons</p>
          </div>

          <ul
            aria-hidden="true"
            className="mt-6 grid grid-cols-6 gap-x-2 gap-y-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12"
          >
            {TOOL_ICONS.map(([file]) => (
              <li key={file} className="group/icon flex items-center justify-center">
                <img
                  src={`/icons/${file}.svg`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width="28"
                  height="28"
                  className="h-6 w-6 object-contain opacity-55 brightness-0 transition-opacity duration-300 group-hover/icon:opacity-100 md:h-7 md:w-7"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
