import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { scrollToTop } from '@/lib/lenis'
import { profile, socials } from '@/lib/data'

const [emailUser, emailDomain] = profile.email.split('@')
const resumeHandle = socials.find((s) => s.label === 'Resume')?.handle ?? 'PDF'

const opensNewTab = (href) => /^https?:/i.test(href) || href.endsWith('.pdf')

const details = [
  { label: 'Phone', value: profile.phoneDisplay, href: `tel:${profile.phone}` },
  { label: 'Location', value: profile.location },
  { label: 'Résumé', value: resumeHandle, href: profile.resume, newTab: true },
]

function ElsewhereLink({ label, href, handle }) {
  const newTab = opensNewTab(href)

  return (
    <li>
      <a
        href={href}
        {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className="group flex items-baseline justify-between gap-5 border-t border-line py-4"
      >
        <span className="text-sm text-ink-muted transition-colors duration-300 group-hover:text-acid group-focus-visible:text-acid">
          {label}
        </span>
        <span className="flex min-w-0 items-baseline justify-end gap-2 text-right">
          <span className="break-words font-mono text-[0.6875rem] leading-[1.4] tracking-[0.02em] text-ink-muted transition-colors duration-300 group-hover:text-acid group-focus-visible:text-acid">
            {handle}
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 text-xs leading-none text-ink-dim transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-acid"
          >
            {newTab ? '↗' : '→'}
          </span>
        </span>
        {newTab && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    </li>
  )
}

export default function Contact() {
  const rootRef = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const root = rootRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      gsap.from('[data-reveal]', {
        y: 24,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'expo.out',
        scrollTrigger: {
          trigger: root,
          start: 'top 78%',
          once: true,
        },
      })
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <footer
      id="contact"
      aria-labelledby="contact-title"
      className="relative border-t border-line"
    >
      <div className="footer-dots" aria-hidden="true">
        <div className="footer-dots__line" />
      </div>
      <div ref={rootRef} className="shell py-[clamp(5rem,10vw,9rem)]">
        <div data-reveal className="flex items-start justify-between gap-6">
          <div>
            <p className="eyebrow">06 / Contact</p>
            <p className="mono mt-4 text-ink-muted">Get in touch</p>
          </div>
          <span
            aria-hidden="true"
            className="display select-none text-outline text-[clamp(2.5rem,7vw,5rem)]"
          >
            CSK
          </span>
        </div>

        <h2
          id="contact-title"
          data-reveal
          className="mt-[clamp(2.5rem,6vw,4.5rem)]"
        >
          <span className="sr-only">Contact: </span>
          <a
            href={`mailto:${profile.email}`}
            className="group block break-words font-display text-[clamp(1.9rem,6vw,5.5rem)] font-medium leading-[0.98] tracking-[-0.04em] text-ink"
          >
            <span className="block sm:inline">{emailUser}</span>
            <span className="block sm:inline">@{emailDomain}</span>
            <span
              aria-hidden="true"
              className="relative mt-5 block h-px w-full bg-line"
            >
              <span className="absolute inset-0 origin-left scale-x-0 bg-acid transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100" />
            </span>
          </a>
        </h2>

        <div className="mt-[clamp(3.5rem,7vw,6rem)] grid gap-12 border-t border-line pt-10 lg:grid-cols-12 lg:gap-10">
          <div data-reveal className="lg:col-span-7">
            <p className="mono text-ink-muted">Direct</p>
            <dl className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-0">
              {details.map((item, i) => (
                <div
                  key={item.label}
                  className={`border-t border-line pt-4 ${
                    i > 0 ? 'sm:border-l sm:pl-6' : ''
                  } ${i < 2 ? 'sm:pr-6' : ''}`}
                >
                  <dt className="mono text-ink-muted">{item.label}</dt>
                  <dd className="mt-2 text-sm text-ink">
                    {item.href ? (
                      <a
                        href={item.href}
                        {...(item.newTab
                          ? { target: '_blank', rel: 'noopener noreferrer' }
                          : {})}
                        className="inline-flex items-baseline gap-1.5 transition-colors duration-300 hover:text-acid focus-visible:text-acid"
                      >
                        <span className="sr-only">{item.label}: </span>
                        {item.value}
                        {item.newTab && <span aria-hidden="true">↗</span>}
                        {item.newTab && (
                          <span className="sr-only"> (opens in a new tab)</span>
                        )}
                      </a>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div data-reveal className="lg:col-span-5">
            <p className="mono text-ink-muted">Elsewhere</p>
            <ul className="mt-6 border-b border-line">
              {socials.map((social) => (
                <ElsewhereLink key={social.label} {...social} />
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-[clamp(4rem,8vw,6rem)] flex flex-col gap-4 border-t border-line pt-6 sm:grid sm:grid-cols-3 sm:items-center sm:gap-0">
          <p className="text-xs text-ink-muted">© 2026 {profile.name}</p>
          <p className="mono text-ink-muted sm:text-center">{profile.location}</p>
          <button
            type="button"
            onClick={() => scrollToTop()}
            className="group inline-flex items-center gap-2 self-start text-left mono text-ink-muted transition-colors duration-300 hover:text-acid focus-visible:text-acid sm:justify-self-end sm:self-center"
          >
            Back to top
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-300 group-hover:-translate-y-1"
            >
              ↑
            </span>
          </button>
        </div>
      </div>
    </footer>
  )
}
