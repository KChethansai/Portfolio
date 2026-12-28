import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useReducedMotion } from '@/lib/performance'
import { education, facts, profile } from '@/lib/data'

// Exact substrings lifted from profile.summary — the words are never altered.
const HIGHLIGHTS = ['full-stack MERN applications', '150+ conditions', 'CGPA 8.91']
const escapeRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const HIGHLIGHT_RE = new RegExp(`(${HIGHLIGHTS.map(escapeRe).join('|')})`, 'g')

function Statement({ text }) {
  return text
    .split(HIGHLIGHT_RE)
    .map((part, i) =>
      HIGHLIGHTS.includes(part) ? (
        <span key={`${part}-${i}`} className="text-acid">
          {part}
        </span>
      ) : (
        part
      ),
    )
}

const FACT_VALUE =
  'font-display text-[1.0625rem] leading-snug tracking-[-0.01em] text-ink md:text-lg'

export default function About() {
  const sectionRef = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = sectionRef.current
    if (!root) return

    const head = root.querySelectorAll('[data-about-head]')
    const statement = root.querySelector('[data-about-statement]')
    const mask = root.querySelector('[data-about-mask]')
    const factsList = root.querySelector('[data-about-facts]')
    const factRows = root.querySelectorAll('[data-about-fact]')
    const edu = root.querySelector('[data-about-edu]')

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set([...head, mask, ...factRows, edu], { autoAlpha: 1, y: 0, yPercent: 0 })
        return
      }

      gsap.from(head, {
        y: 18,
        autoAlpha: 0,
        duration: 0.9,
        stagger: 0.08,
        ease: 'expo.out',
        scrollTrigger: { trigger: root, start: 'top 78%', once: true },
      })

      gsap.from(mask, {
        yPercent: 104,
        duration: 1.15,
        ease: 'expo.out',
        scrollTrigger: { trigger: statement, start: 'top 82%', once: true },
      })

      gsap.from(factRows, {
        y: 14,
        autoAlpha: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: 'power2.out',
        scrollTrigger: { trigger: factsList, start: 'top 84%', once: true },
      })

      gsap.from(edu, {
        y: 16,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'expo.out',
        scrollTrigger: { trigger: edu, start: 'top 92%', once: true },
      })
    }, root)

    return () => ctx.revert()
  }, [reduced])

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-labelledby="about-title"
      className="relative border-t border-line"
    >
      <div aria-hidden="true" className="absolute left-0 top-0 h-px w-20 bg-acid md:w-32" />

      <div className="shell py-[clamp(5rem,10vw,9rem)]">
        <header className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <p data-about-head className="eyebrow">
              01 / About
            </p>
            <h2
              id="about-title"
              data-about-head
              className="display text-[clamp(3.5rem,8vw,7rem)] uppercase text-ink"
            >
              About
              <span aria-hidden="true" className="text-acid">
                .
              </span>
            </h2>
          </div>

          <div
            data-about-head
            className="flex items-end justify-between gap-6 lg:col-span-5 lg:justify-end lg:gap-8"
          >
            <span
              aria-hidden="true"
              className="display text-outline hidden select-none text-[clamp(4rem,6.5vw,6rem)] lg:block"
            >
              01
            </span>
            <div className="flex flex-col gap-2 lg:items-end lg:text-right">
              <p className="mono text-ink">{profile.location}</p>
              <p className="mono text-ink-muted">{profile.degreeShort}</p>
            </div>
          </div>
        </header>

        <div className="mt-14 grid gap-14 lg:mt-24 lg:grid-cols-12 lg:gap-14">
          <div data-about-statement className="flex flex-col gap-8 lg:col-span-7">
            <div className="overflow-hidden">
              <p
                data-about-mask
                className="font-display text-[clamp(1.5rem,2.9vw,2.6rem)] font-medium leading-[1.22] tracking-[-0.02em] text-ink"
              >
                <Statement text={profile.summary} />
              </p>
            </div>
            <p className="mono flex items-center gap-3 text-ink-muted">
              <span aria-hidden="true" className="h-px w-8 bg-acid" />
              {profile.name}
            </p>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-line lg:pl-10 xl:pl-12 lg:sticky lg:top-28 lg:self-start">
            <dl data-about-facts>
              {facts.map((fact) => {
                const isCgpa = fact.label === 'CGPA'
                return (
                  <div
                    key={fact.label}
                    data-about-fact
                    className="grid grid-cols-[5.25rem_1fr] gap-x-4 border-t border-line py-5 last:border-b sm:grid-cols-[6rem_1fr] md:py-6"
                  >
                    <dt className={`mono pt-1 ${isCgpa ? 'text-acid' : 'text-ink-muted'}`}>
                      {fact.label}
                    </dt>
                    <dd className="flex flex-col gap-2">
                      <p
                        className={
                          isCgpa
                            ? 'font-display text-[clamp(2.25rem,4vw,3rem)] leading-[0.85] tracking-[-0.03em] text-ink'
                            : FACT_VALUE
                        }
                      >
                        {fact.value}
                      </p>
                      <p className="mono text-ink-muted">{fact.meta}</p>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        </div>

        <div data-about-edu className="mt-16 border-y border-line md:mt-24">
          <div className="grid gap-4 py-6 lg:grid-cols-12 lg:items-baseline lg:gap-6 lg:py-7">
            <p className="mono text-ink-muted lg:col-span-2">Education</p>
            <p className="font-display text-[1.15rem] leading-snug tracking-[-0.01em] text-ink lg:col-span-5 lg:text-[1.35rem]">
              {education.degree} · {education.field}
            </p>
            <p className="text-sm text-ink-muted lg:col-span-3">
              {education.university}, {education.location}
            </p>
            <div className="flex flex-col gap-1.5 lg:col-span-2 lg:text-right">
              <p className="mono text-ink-muted">{education.years}</p>
              <p className="mono text-acid">CGPA {education.cgpa}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
