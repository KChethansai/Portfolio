import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { certifications } from '@/lib/data'

const ISSUERS = [...new Set(certifications.map((c) => c.issuer))].join(' / ')

function BadgeMark({ item }) {
  if (item.badge) {
    return (
      <img
        src={item.badge}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="h-full w-auto max-w-full object-contain opacity-90 saturate-[0.7] transition duration-500 ease-out group-hover:scale-[1.03] group-hover:opacity-100 group-hover:saturate-100"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full flex-col items-center justify-center gap-3"
    >
      <span className="text-outline font-display text-[5.5rem] leading-[0.78]">G</span>
      <span className="font-mono text-[0.65rem] uppercase tracking-[0.34em] text-ink-dim">
        Drive
      </span>
      <span className="h-px w-8 bg-acid" />
    </div>
  )
}

function CredentialTile({ item, index }) {
  return (
    <li className="bg-background">
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${item.title} — ${item.issuer} (opens in a new tab)`}
        data-badge-tile
        className="group relative flex h-full flex-col bg-background p-5 transition-colors duration-300 hover:bg-surface focus-visible:bg-surface md:p-6"
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-10 h-px origin-left scale-x-0 bg-acid transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
        <span
          aria-hidden="true"
          className="mono absolute right-4 top-4 text-ink-dim md:right-5 md:top-5"
        >
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="flex h-44 items-center justify-center md:h-48">
          <BadgeMark item={item} />
        </div>

        <div className="mt-6 flex flex-1 flex-col">
          <h3 className="font-display text-[clamp(1.1rem,1.35vw,1.4rem)] leading-[1.18] tracking-[-0.01em] text-ink">
            {item.title}
          </h3>
          <div className="mt-auto flex items-end justify-between gap-4 pt-6">
            <p className="mono text-ink-muted">{item.issuer}</p>
            <span
              aria-hidden="true"
              className="mono shrink-0 text-ink-muted transition-colors duration-300 group-hover:text-acid group-focus-visible:text-acid"
            >
              Verify{' '}
              <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                ↗
              </span>
            </span>
          </div>
        </div>
      </a>
    </li>
  )
}

export default function Certificates() {
  const rootRef = useRef(null)
  const gridRef = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = rootRef.current
    const grid = gridRef.current
    if (!root || !grid || reduced) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        grid.querySelectorAll('[data-badge-tile]'),
        { y: 26, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.75,
          ease: 'expo.out',
          stagger: 0.04,
          scrollTrigger: { trigger: grid, start: 'top 85%', once: true },
        },
      )
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <section
      ref={rootRef}
      id="badges"
      aria-labelledby="badges-title"
      className="relative border-t border-line"
    >
      <div className="shell py-[clamp(5rem,10vw,9rem)]">
        <header className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">04 / Badges</p>
            <h2
              id="badges-title"
              className="display mt-5 text-[clamp(2.75rem,8vw,6.5rem)] text-ink"
            >
              Certificates
            </h2>
          </div>
          <p className="mono text-ink-muted md:text-right">
            <span>{certifications.length} credentials</span>
            <span aria-hidden="true" className="px-2 text-ink-dim">
              ·
            </span>
            <span>{ISSUERS}</span>
          </p>
        </header>

        <ul
          ref={gridRef}
          className="mt-12 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 md:mt-16 lg:grid-cols-3"
        >
          {certifications.map((item, index) => (
            <CredentialTile key={item.id} item={item} index={index} />
          ))}
        </ul>

        <p className="mono mt-6 text-ink-muted">
          All credentials open the issuer’s verification page.
        </p>
      </div>
    </section>
  )
}
