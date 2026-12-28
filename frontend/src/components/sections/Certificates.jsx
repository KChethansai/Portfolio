import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { revealFades, revealLines } from '@/lib/motion'
import SectionHeading from '@/components/fx/SectionHeading'
import { certifications } from '@/lib/data'

function BadgeMark({ item }) {
  if (item.badge) {
    return (
      <img
        src={item.badge}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="h-full w-auto max-w-full object-contain transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
      />
    )
  }
  return (
    <div aria-hidden="true" className="flex h-full w-full flex-col items-center justify-center gap-3">
      <span className="display text-outline text-[5rem] leading-[0.8]">G</span>
      <span className="mono text-muted">Drive</span>
    </div>
  )
}

export default function Certificates() {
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
    <section id="badges" ref={rootRef} aria-labelledby="badges-title" className="border-t border-line">
      <div className="shell section">
        <SectionHeading eyebrow="04 / Badges" id="badges-title" lines={['Certificates']} />

        <ul data-fade className="mt-12 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
          {certifications.map((item, index) => (
            <li key={item.id} className="bg-bg">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.title} — ${item.issuer} (opens in a new tab)`}
                className="group flex h-full flex-col bg-bg p-5 transition-colors duration-300 hover:bg-surface md:p-6"
              >
                <span className="mono self-end text-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="flex h-44 items-center justify-center md:h-48">
                  <BadgeMark item={item} />
                </span>
                <span className="mt-6 flex flex-1 flex-col">
                  <span className="display text-[clamp(1.1rem,1.35vw,1.4rem)] leading-[1.18]">
                    {item.title}
                  </span>
                  <span className="mt-auto flex items-end justify-between gap-4 pt-6">
                    <span className="mono text-muted">{item.issuer}</span>
                    <span className="mono link-line text-fg">
                      Verify{' '}
                      <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                        ↗
                      </span>
                    </span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
