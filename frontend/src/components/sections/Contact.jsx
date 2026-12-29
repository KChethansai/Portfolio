import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { navigateTo, navigateToTop } from '@/lib/lenis'
import { revealFades, revealLines } from '@/lib/motion'
import { nav, profile, socials } from '@/lib/data'

const [emailUser, emailDomain] = profile.email.split('@')
const resumeHandle = socials.find((s) => s.label === 'Resume')?.handle ?? 'PDF'
const opensNewTab = (href) => /^https?:/i.test(href) || href.endsWith('.pdf')

const details = [
  { label: 'Phone', value: profile.phoneDisplay, href: `tel:${profile.phone}` },
  { label: 'Location', value: profile.location },
  { label: 'Résumé', value: resumeHandle, href: profile.resume, newTab: true },
]

function FooterLink({ href, children, label }) {
  const newTab = opensNewTab(href)
  return (
    <a
      href={href}
      {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      aria-label={label}
      className="link-line inline-flex items-baseline gap-1.5 text-fg"
    >
      {children}
      {newTab && (
        <span aria-hidden="true" className="text-xs text-muted">
          ↗
        </span>
      )}
      {newTab && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}

export default function Contact() {
  const reduced = useReducedMotion()
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    // On desktop the footer is position:fixed behind the page, so its
    // elements' viewport positions never move with scroll — a normal
    // 'top 85%' trigger is already satisfied at load and the reveal
    // would finish while the page still covers the footer. Instead,
    // trigger at the absolute scroll position where the page's bottom
    // edge uncovers the element's (fixed) viewport line, 80px early so
    // the 0.28s reveal is underway as the content peeks into view.
    // In-flow (mobile/tablet/reduced layout) the element trigger is
    // correct. Evaluated on every ScrollTrigger.refresh, so resizing
    // across the breakpoint keeps the right rule.
    const startFor = (el) => {
      const fixedFooter = window.matchMedia(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      ).matches
      if (!fixedFooter) return 'top 85%'
      const wrap = document.querySelector('.has-footer-reveal')
      if (!wrap) return 'top 85%'
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      )
      const wrapBottomDoc = wrap.getBoundingClientRect().bottom + window.scrollY
      const elTop = el.getBoundingClientRect().top
      return Math.min(maxScroll, Math.max(0, wrapBottomDoc - elTop - 80))
    }
    const ctx = gsap.context(() => {
      revealLines(root, { start: startFor })
      revealFades(root, { start: startFor })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <footer id="contact" ref={rootRef} aria-labelledby="contact-title" className="footer-reveal bg-bg">
      <div className="shell flex h-full flex-col justify-between pb-10 pt-24 md:pb-12 md:pt-28">
        <div>
          {/* No [data-fade] here: the Funnel seam owns the button's opacity
              in morph mode — one reveal system per element. */}
          <div className="flex items-center justify-between gap-6">
            <a
              id="contact-morph-btn"
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-2 border border-line-strong bg-surface px-5 py-2.5 text-sm font-medium text-fg transition-colors duration-300 hover:border-fg hover:bg-fg hover:text-bg"
            >
              Say hello
              <span aria-hidden="true">↗</span>
            </a>
            <button
              type="button"
              onClick={() => navigateToTop()}
              className="link-line mono group inline-flex items-center gap-2 text-muted hover:text-fg"
            >
              Back to top
              <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:-translate-y-1">
                ↑
              </span>
            </button>
          </div>

          <h2 id="contact-title" data-lines className="display mt-8 text-[clamp(1.9rem,5.4vw,4.75rem)] leading-[1.02]">
            <span className="lm">
              <span data-line-inner className="li">
                <a href={`mailto:${profile.email}`} className="break-all text-fg">
                  <span className="sr-only">Email: </span>
                  {emailUser}@{emailDomain}
                </a>
              </span>
            </span>
          </h2>
        </div>

        <div data-fade className="mt-10 grid gap-10 border-t border-line pt-8 sm:grid-cols-3">
          <nav aria-label="Direct">
            <ul className="space-y-2.5">
              {details.map((item) => (
                <li key={item.label} className="text-fg">
                  {item.href ? (
                    <FooterLink href={item.href} label={`${item.label}: ${item.value}`}>
                      {item.value}
                    </FooterLink>
                  ) : (
                    item.value
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Elsewhere">
            <ul className="space-y-2.5">
              {socials.map((social) => (
                <li key={social.label}>
                  <FooterLink href={social.href} label={`${social.label}: ${social.handle}`}>
                    {social.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer">
            <ul className="space-y-2.5">
              {nav.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="link-line text-fg"
                    onClick={(e) => {
                      e.preventDefault()
                      navigateTo(item.href)
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div data-fade className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
          <p className="display text-xl text-fg md:text-2xl">{profile.name}</p>
          <p className="mono text-muted">
            © 2026 · {profile.location}
          </p>
        </div>
      </div>
    </footer>
  )
}
