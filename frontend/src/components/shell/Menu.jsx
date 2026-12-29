import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateTo, startScroll, stopScroll } from '@/lib/lenis'
import { nav, profile, socials } from '@/lib/data'
import { useReducedMotion } from '@/lib/performance'

export default function Menu({ open, onClose }) {
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const reduced = useReducedMotion()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const didNavigateRef = useRef(false)
  const wasOpenRef = useRef(false)

  // Scroll lock + Escape + focus trap. The overlay is inert when closed.
  useEffect(() => {
    if (!open) return
    stopScroll()
    document.documentElement.classList.add('no-scroll')
    didNavigateRef.current = false
    const panel = panelRef.current
    const focusables = panel?.querySelectorAll('a[href], button:not([disabled])')
    const first = focusables?.[0]
    const t = requestAnimationFrame(() => first?.focus())

    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !focusables?.length) return
      const list = Array.from(focusables)
      const firstEl = list[0]
      const lastEl = list[list.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(t)
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('no-scroll')
      startScroll()
    }
  }, [open])

  useEffect(() => {
    const root = rootRef.current
    const panel = panelRef.current
    if (!root || !panel) return
    const links = panel.querySelectorAll('[data-menu-link]')
    const meta = panel.querySelectorAll('[data-menu-meta]')

    const restoreFocusIfNeeded = () => {
      if (wasOpenRef.current && !didNavigateRef.current) {
        document.querySelector('[aria-controls="site-menu"]')?.focus()
      }
      wasOpenRef.current = false
      didNavigateRef.current = false
    }

    if (open) wasOpenRef.current = true

    if (reduced) {
      gsap.set(root, {
        clipPath: open ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)',
        pointerEvents: open ? 'auto' : 'none',
      })
      gsap.set([links, meta], { autoAlpha: open ? 1 : 0, yPercent: 0, rotate: 0, y: 0 })
      if (!open) restoreFocusIfNeeded()
      return
    }

    let tl = null
    if (open) {
      gsap.killTweensOf([root, links, meta])
      tl = gsap.timeline({ defaults: { ease: 'expo.out', overwrite: 'auto' } })
      tl.set(root, { pointerEvents: 'auto' })
      tl.to(root, { clipPath: 'inset(0 0 0% 0)', duration: 0.9 }, 0)
      tl.to(
        links,
        {
          startAt: { yPercent: 115, rotate: 4, autoAlpha: 0 },
          yPercent: 0,
          rotate: 0,
          autoAlpha: 1,
          duration: 0.95,
          stagger: 0.04,
        },
        0.18,
      )
      tl.to(
        meta,
        { startAt: { y: 18, autoAlpha: 0 }, y: 0, autoAlpha: 1, duration: 0.75, stagger: 0.03 },
        0.34,
      )
    } else if (root.style.pointerEvents === 'auto') {
      gsap.killTweensOf([root, links, meta])
      tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
      tl.to(links, { yPercent: -40, autoAlpha: 0, duration: 0.28, stagger: 0.018, ease: 'power2.in' })
      tl.to(meta, { autoAlpha: 0, duration: 0.18, ease: 'power2.in' }, 0)
      tl.to(root, { clipPath: 'inset(0 0 100% 0)', duration: 0.65, ease: 'expo.inOut' }, 0.04)
      tl.set(root, { pointerEvents: 'none' })
      tl.call(restoreFocusIfNeeded)
    } else if (!open) {
      restoreFocusIfNeeded()
    }
    return () => {
      tl?.kill()
    }
  }, [open, reduced])

  // Teleport instantaneously while the opaque menu overlay conceals the swap,
  // then lift the menu cleanly onto the settled destination section.
  const go = (href) => {
    didNavigateRef.current = true
    navigateTo(href)
    closeRef.current?.()
  }

  return (
    <div
      ref={rootRef}
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      aria-hidden={!open}
      inert={!open}
      className="fixed inset-0 z-[95] bg-bg text-fg"
      style={{ clipPath: 'inset(0 0 100% 0)', pointerEvents: 'none' }}
    >
      <div ref={panelRef} className="shell flex h-full flex-col py-6 md:py-8">
        <div className="flex items-center justify-between">
          <span className="font-display text-lg tracking-tight md:text-xl">chethan©</span>
          <button
            type="button"
            onClick={onClose}
            className="group flex items-center gap-3 py-2"
            aria-label="Close menu"
          >
            <span className="mono text-muted transition-colors group-hover:text-muted">Close</span>
            <span aria-hidden="true" className="relative block h-3 w-3">
              <span className="absolute left-0 top-1/2 h-px w-3 -rotate-45 bg-current" />
              <span className="absolute left-0 top-1/2 h-px w-3 rotate-45 bg-current" />
            </span>
          </button>
        </div>

        <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.35fr_0.65fr]">
          <nav aria-label="Primary">
            <ul className="flex flex-col">
              {nav.map((item) => (
                <li key={item.href} className="overflow-hidden">
                  <a
                    href={item.href}
                    data-menu-link
                    onClick={(e) => {
                      e.preventDefault()
                      go(item.href)
                    }}
                    className="group flex items-baseline gap-4 py-1.5 md:gap-6"
                  >
                    <span className="display text-[clamp(2.5rem,7.2vw,6.5rem)] uppercase leading-[0.95] text-fg transition-colors duration-300 group-hover:text-muted">
                      {item.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-8 lg:border-l lg:border-line lg:pl-10">
            <div data-menu-meta>
              <a
                href={`mailto:${profile.email}`}
                className="font-display break-all text-xl tracking-tight text-fg transition-colors hover:text-muted md:text-2xl"
              >
                {profile.email}
              </a>
            </div>
            <div data-menu-meta>
              <a
                href={`tel:${profile.phone}`}
                className="font-display text-xl tracking-tight text-fg transition-colors hover:text-muted md:text-2xl"
              >
                {profile.phoneDisplay}
              </a>
            </div>
            <div data-menu-meta>
              <ul className="flex flex-col gap-2">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target={s.href.startsWith('http') ? '_blank' : undefined}
                      rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="group inline-flex items-baseline gap-3"
                    >
                      <span className="font-display text-lg text-fg transition-colors group-hover:text-muted md:text-xl">
                        {s.label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
