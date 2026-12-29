import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateTo } from '@/lib/lenis'
import { clearMorphEntries, setMorphEntries } from '@/lib/morph-registry'
import { facts, profile } from '@/lib/data'
import { createMorphRenderer } from '@/components/morph/renderer'
import { COMPONENTS } from '@/components/morph/components'
import ScrollCue from '@/components/fx/ScrollCue'

// ---------------------------------------------------------------------------
// Morph set 2 stage — shared WebGL2 glass renderer driven by ONE global
// progress (reference tick): integer part = component, fraction = seam.
// Only one seam is live at a time; at rest the canvas is hidden and only
// the real HTML cards show. The project Stack (work) is untouched: it only
// lends its first/last cards to the seams that touch it.
// ---------------------------------------------------------------------------

const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp = (a, b, t) => a + (b - a) * t

const HERO_TITLE = 'Chethan Sai Kakunuri'
const ABOUT_STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

function layoutBase(s, W, H) {
  const m = W < 700
  const w = Math.min(W * 0.9, 1160)
  const x = (W - w) / 2
  const R = (lx, ly, lw, lh, lr) => ({ x: lx, y: ly, w: lw, h: lh, r: lr })
  if (s === 0) return R(x, H * 0.08, w, H * 0.84, 6)
  const a = w * (m ? 1 : 0.74)
  return R((W - a) / 2, H * 0.2, a, H * 0.6, 72)
}

function docRect(el, sy) {
  if (!el) return null
  const prev = el.style.transform
  el.style.transform = ''
  const r = el.getBoundingClientRect()
  el.style.transform = prev
  return { x: r.left, y: r.top + sy, w: r.width, h: r.height }
}

function MaskedWords({ text }) {
  return (
    <span aria-hidden="true">
      {text.split(' ').map((word, wi) => (
        <span key={`${word}-${wi}`}>
          {wi ? ' ' : ''}
          <span className="cm-w">
            {[...word].map((ch, ci) => (
              <span key={ci} className="cm-c">
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

export default function CleanMorphStage({ onFallback }) {
  const trackRef = useRef(null)
  const canvasRef = useRef(null)
  const textRef = useRef(null)
  const boxRefs = useRef([null, null])
  const anchorRefs = useRef([null, null])
  const fallbackRef = useRef(onFallback)
  fallbackRef.current = onFallback

  useEffect(() => {
    const track = trackRef.current
    const cv = canvasRef.current
    const text = textRef.current
    if (!track || !cv || !text) return

    const renderer = createMorphRenderer(cv, (msg) => fallbackRef.current?.(msg))
    if (!renderer) return

    const boxEls = boxRefs.current.slice()
    const mainEl = document.getElementById('main-content')
    const expSec = document.getElementById('experience')
    const skillsSec = document.getElementById('skills')
    const certsSec = document.getElementById('badges')
    const ptr = [0, 0, 0]
    const B = new Float32Array(32)
    const Rad = new Float32Array(8)
    const D = new Float32Array(36)

    let W = 0
    let H = 0
    let dpr = 1
    let lost = false
    let disposed = false
    let liveTracked = -1
    let shellsOn = false
    let lastOpacity = -1
    let lastCanvasVisible = null
    const radiusMap = new Map()
    const bgMap = new Map()
    const borderMap = new Map()
    const touched = new Map()
    const surface = new Map()
    const boxState = new Map()

    const computedRadius = (el) => {
      try {
        return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
      } catch {
        return 0
      }
    }
    const hasBg = (el) => {
      try {
        return getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'
      } catch {
        return false
      }
    }

    const surfOn = (el) => {
      let rec = surface.get(el)
      if (!rec) {
        rec = { bg: el.style.background, count: 0 }
        surface.set(el, rec)
      }
      if (rec.count === 0) el.style.background = 'transparent'
      rec.count++
    }
    const surfOff = (el) => {
      const rec = surface.get(el)
      if (!rec) return
      rec.count--
      if (rec.count <= 0) {
        el.style.background = rec.bg
        surface.delete(el)
      }
    }

    const touch = (el) => {
      if (touched.has(el)) return
      const surfEls = bgMap.get(el) || [el]
      surfEls.forEach(surfOn)
      touched.set(el, {
        surfEls,
        bs: el.style.boxShadow,
        bc: el.style.borderColor,
        color: el.style.color,
        borders: (borderMap.get(el) || []).map((a) => [a, a.style.borderColor]),
        pe: el.style.pointerEvents,
        // ALL descendants, not just direct children: seam text fades are
        // applied per-descendant (below). Fading only direct children
        // left nested spans (the masked hero title) at inherited
        // opacity — the large translucent ghost behind incoming scenes.
        kids: [...el.querySelectorAll('*')].map((k) => [k, k.style.opacity]),
        lastV: -1,
      })
      el.style.boxShadow = 'none'
      el.style.borderColor = 'transparent'
      el.style.color = 'transparent'
      el.style.pointerEvents = 'none'
      ;(borderMap.get(el) || []).forEach((a) => {
        a.style.borderColor = 'transparent'
      })
    }

    const untouch = (el) => {
      const rec = touched.get(el)
      if (!rec) return
      touched.delete(el)
      rec.surfEls.forEach(surfOff)
      el.style.boxShadow = rec.bs
      el.style.borderColor = rec.bc
      el.style.color = rec.color
      rec.borders.forEach(([a, bc]) => {
        a.style.borderColor = bc
      })
      el.style.pointerEvents = rec.pe
      rec.kids.forEach(([k, op]) => {
        k.style.opacity = op
      })
    }
    const untouchAll = () => [...touched.keys()].forEach(untouch)

    const setShells = (on) => {
      if (shellsOn === on) return
      shellsOn = on
      ;[mainEl, track].filter(Boolean).forEach((el) => (on ? surfOn(el) : surfOff(el)))
    }

    const measure = () => {
      if (disposed || lost) return
      W = text.clientWidth || window.innerWidth
      H = text.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      renderer.resize(W, H, dpr)

      COMPONENTS.forEach((c) => {
        c.cards = [...document.querySelectorAll(c.select)]
        c.cards.forEach((el) => {
          radiusMap.set(el, c.radius ?? computedRadius(el))
        })
      })

      // Precompute each card's transparent-surface list (itself and ancestors
      // with backgrounds; descendants are hidden by direct-child opacity)
      // so seam transitions never read computed styles mid-frame.
      bgMap.clear()
      borderMap.clear()
      COMPONENTS.forEach((c) =>
        c.cards.forEach((el) => {
          const list = []
          if (hasBg(el)) list.push(el)
          let anc = el.parentElement
          while (anc && anc !== mainEl && list.length < 60) {
            if (hasBg(anc)) list.push(anc)
            anc = anc.parentElement
          }
          bgMap.set(el, list.length ? list : [el])
          const borders = []
          let banc = el.parentElement
          while (banc && banc !== mainEl) {
            try {
              if (parseFloat(getComputedStyle(banc).borderTopWidth) > 0) borders.push(banc)
            } catch {
              // ignore inaccessible styles
            }
            banc = banc.parentElement
          }
          borderMap.set(el, borders)
        }),
      )

      // Resting Hero/About boxes keep their existing laid-out positions.
      ;[0, 1].forEach((s) => {
        const b = boxRefs.current[s]
        if (!b) return
        const r = layoutBase(s, W, H)
        b.style.left = `${r.x}px`
        b.style.top = `${r.y}px`
        b.style.width = `${r.w}px`
        b.style.height = `${r.h}px`
      })

      // One global progress: each component after Hero contributes its entry
      // as clamp((sy - start) / len) — the reference goal formula expressed
      // in scroll ranges so only one seam is ever active.
      //
      // Seam timing (real content boxes, not section boxes): a flow seam
      // starts when the bottom of the outgoing content reaches 45% of the
      // viewport height and ends when the top of the incoming content
      // reaches 30% — with one short-viewport refinement: the seam also
      // ends no later than headingTop-95px so the incoming heading always
      // clears the fixed 80px header at its reading position. The
      // outgoing fade (t 0.25-0.55) therefore only begins once the
      // outgoing bottom has scrolled up to ~30% (near the top of the
      // screen), never while it is being read in the middle.
      // Hero->About is the reference pace and is unchanged (sticky stage,
      // 0.30H plateau + 0.5H travel). About->Work is timed in Fix 4 below
      // (sticky outgoing has no travelling bottom). Contact's incoming
      // top is the button's equivalent doc top at rest (maxScroll + its
      // fixed viewport top); it stays covered by main until late, so it
      // is never pre-shown.
      const sy = window.scrollY || window.pageYOffset || 0
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - H)
      const topOf = (el) => {
        const r = docRect(el, sy)
        return r ? r.y : 0
      }
      const bottomOf = (el) => topOf(el) + (el ? el.offsetHeight : 0)
      const firstOf = (sel) => document.querySelector(sel)
      const lastOf = (sel) => [...document.querySelectorAll(sel)].pop()
      // Seam construction from ideal geometry. Constraints are applied
      // BEFORE the duration is derived, in priority order:
      //   1. no overlap — start clears the previous seam's end (+gap),
      //   2. exact landing — end stays at the geometry-derived position,
      //   3. minimum travel — a seam is never compressed toward 1px.
      // Reclaiming length moves the start earlier (shrinking the gap,
      // floor 40px) before ever moving the end past its landing; the
      // end moves only when every other option is exhausted, and never
      // past capEnd (heading clearance / maxScroll).
      const MIN_GAP = 40
      const SEAM_GAP = H * 0.12
      const MIN_SEAM = Math.max(200, H * 0.3)
      const seq = (idealStart, idealEnd, prevEnd, capEnd = Infinity) => {
        let start = idealStart
        let end = Math.min(idealEnd, capEnd)
        if (prevEnd >= 0) start = Math.max(start, prevEnd + SEAM_GAP)
        if (end - start < MIN_SEAM) {
          const earliest = prevEnd >= 0 ? prevEnd + MIN_GAP : 0
          start = Math.max(earliest, end - MIN_SEAM)
          if (end - start < MIN_SEAM) {
            end = Math.min(capEnd, start + MIN_SEAM)
            if (end - start < MIN_SEAM) start = Math.max(earliest, end - MIN_SEAM)
          }
        }
        if (end <= start) end = start + 1
        return { start, len: end - start, end }
      }
      const flow = (nextEl, offsetH, prevEnd) =>
        seq(topOf(nextEl) - H * offsetH, topOf(nextEl) - H * 0.3, prevEnd)
      const timed = (outBottomDoc, inTopDoc, headingEl, prevEnd) => {
        const start = outBottomDoc - H * 0.45
        const cap = Math.min(headingEl ? topOf(headingEl) - 95 : Infinity, maxScroll)
        const endV = Math.min(inTopDoc - H * 0.3, cap)
        return seq(start, endV, prevEnd, cap)
      }
      const projectsSec = document.getElementById('projects')
      let prevEnd = -1
      const eAbout = seq(H * 0.3, H * 0.8, prevEnd)
      prevEnd = eAbout.end
      // About->Work (Fix 4): 0.5H travel like Hero->About (top-0.8H to
      // top-0.3H). Its outgoing box is sticky (no travelling bottom), so
      // it is timed by the incoming card top; the long static About
      // plateau was caused by the 360vh track (see track div) and is
      // shortened with it, keeping total About->Projects travel
      // (plateau + seam) comparable to Hero->About.
      const eWork = flow(projectsSec, 0.8, prevEnd)
      prevEnd = eWork.end
      // Work->Experience outgoing bottom: the sticky MediCheck card's
      // visual bottom is pinned to the Projects section bottom (= the
      // Experience section top, adjacent in flow) once it sticks, which
      // is the position the 45% rule measures.
      const eExp = timed(topOf(expSec), topOf(firstOf('#experience [data-timeline] article')), expSec?.querySelector('h2'), prevEnd)
      prevEnd = eExp.end
      const eSkills = timed(bottomOf(lastOf('#experience [data-timeline] article')), topOf(firstOf('[data-skill-group]')), skillsSec?.querySelector('h2'), prevEnd)
      prevEnd = eSkills.end
      const eCerts = timed(bottomOf(lastOf('[data-skill-group]')), topOf(firstOf('[data-cert-tile]')), certsSec?.querySelector('h2'), prevEnd)
      prevEnd = eCerts.end
      const btnEl = document.getElementById('contact-morph-btn')
      const btnDocTop = maxScroll + (btnEl ? btnEl.getBoundingClientRect().top : 0)
      const eContact = timed(bottomOf(lastOf('[data-cert-tile]')), btnDocTop, null, prevEnd)

      COMPONENTS[0].entry = null
      COMPONENTS[1].entry = eAbout
      COMPONENTS[2].entry = eWork
      COMPONENTS[3].entry = eExp
      COMPONENTS[4].entry = eSkills
      COMPONENTS[5].entry = eCerts
      COMPONENTS[6].entry = eContact

      // Register seam ends + landing positions for the central
      // navigator, computed from the same geometry (never re-derived
      // there). Section landings keep the established reading position
      // (heading clear of the fixed header) but are guaranteed at or
      // past the seam end, so navigation can never strand a half-morph.
      const sectionLanding = (sec, entry, firstCardSel) => {
        if (!sec) return entry.end + 6
        const secTop = topOf(sec)
        const card = firstCardSel ? sec.querySelector(firstCardSel) : null
        const heading = sec.querySelector('h2')
        if (!card) return Math.max(entry.end + 6, secTop - 72)
        const cardOff = topOf(card) - secTop
        const headOff = heading ? topOf(heading) - secTop : cardOff
        const reading = Math.max(Math.min(cardOff - H * 0.3, headOff - 95), headOff - 120) + 6
        return Math.max(entry.end + 6, secTop + reading)
      }
      setMorphEntries({
        about: { ...eAbout, landing: eAbout.end + H * 0.06 },
        projects: { ...eWork, landing: Math.max(eWork.end + 6, topOf(projectsSec) - 72) },
        experience: { ...eExp, landing: sectionLanding(expSec, eExp, '[data-timeline] article') },
        skills: { ...eSkills, landing: sectionLanding(skillsSec, eSkills, '[data-skill-group]') },
        badges: { ...eCerts, landing: sectionLanding(certsSec, eCerts, '[data-cert-tile]') },
        contact: { ...eContact, landing: maxScroll },
      })

      const aboutAnchor = anchorRefs.current[1]
      if (aboutAnchor) aboutAnchor.style.top = `${Math.round(eAbout.end + H * 0.06)}px`
    }

    const pick = (c, key) => (c[key] === undefined ? c.cards : [c.cards[c[key]]])

    const setBox = (idx, visible, interactive) => {
      const b = boxRefs.current[idx]
      if (!b) return
      const key = `${visible}|${interactive}`
      if (boxState.get(b) === key) return
      boxState.set(b, key)
      b.style.visibility = visible ? 'visible' : 'hidden'
      if (interactive) {
        b.removeAttribute('inert')
        b.removeAttribute('aria-hidden')
        b.style.pointerEvents = 'auto'
      } else {
        b.setAttribute('inert', '')
        b.setAttribute('aria-hidden', 'true')
        b.style.pointerEvents = 'none'
      }
    }

    const tick = () => {
      if (lost) return
      const sy = window.scrollY || window.pageYOffset || 0

      // One global progress: integer part = component, fraction = seam.
      // Progress is a pure function of the actual scroll position — no
      // smoothing lag, no scroll-stop snap. Pausing freezes the morph
      // exactly where it is, reversing scrolls it back along the same
      // path, and integer progress lands exactly on a resting state
      // (canvas hidden, real cards shown). Lenis already smooths the
      // scroll position itself, so direct mapping stays jitter-free.
      let goal = 0
      for (let n = 1; n < COMPONENTS.length; n++) {
        const e = COMPONENTS[n].entry
        if (e) goal += clamp((sy - e.start) / e.len)
      }
      const sm = Math.min(COMPONENTS.length - 1, goal)

      const i = Math.min(COMPONENTS.length - 2, Math.floor(sm))
      const t = sm - i
      const live = t > 0 && t < 1
      const A = COMPONENTS[i]
      const Z = COMPONENTS[i + 1]

      // Seam cards go transparent under the glass; at rest only the real
      // HTML cards show (canvas hidden, inline styles restored).
      const liveKey = live ? i : -1
      if (liveKey !== liveTracked) {
        liveTracked = liveKey
        untouchAll()
        setShells(live)
        if (live) {
          A.cards.forEach(touch)
          Z.cards.forEach(touch)
        }
        // Hide non-involved Stack cards while a seam touches the Stack:
        // a transparent source/dest card would otherwise reveal the stuck
        // cards beneath it as a ghost overlap.
        const work = COMPONENTS[2]
        if (work?.cards) {
          const involved = live ? new Set([...pick(A, 'out'), ...pick(Z, 'in')]) : null
          work.cards.forEach((el) => {
            el.style.visibility = involved && !involved.has(el) ? 'hidden' : ''
          })
        }
      }
      if (live) {
        // Seam text windows — a short, ordered hand-off, never a long
        // overlap where both scenes compete: outgoing stays full until
        // t = 0.30 and is fully gone by 0.55; incoming begins only at
        // 0.55 (after the outgoing text has cleared) and is full by
        // 0.80. Between the windows the glass shape alone carries the
        // transition. Opacity is applied to EVERY descendant: fading
        // only direct children left nested spans (masked titles) at
        // inherited opacity, producing the large translucent ghosts.
        ;[A, Z].forEach((c, side) => {
          const v = side === 0 ? clamp(1 - (t - 0.3) / 0.25) : clamp((t - 0.55) / 0.25)
          c.cards.forEach((el) => {
            const rec = touched.get(el)
            if (!rec || Math.abs(rec.lastV - v) < 0.01) return
            rec.lastV = v
            rec.kids.forEach(([k]) => {
              k.style.opacity = `${v}`
            })
          })
        })
      }

      // Hero/About resting visibility + interactivity. About is visible
      // only between the seams (0 < sm < 2): hidden at load (sm = 0, over
      // the Hero) and once the Work seam has landed (sm >= 2, over the
      // landed MarketForge card).
      const restIdx = live ? -1 : Math.round(sm)
      setBox(0, sm < 1 || (live && i === 0), !live && restIdx === 0)
      setBox(1, sm > 0 && (sm < 2 || (live && i === 1)), !live && restIdx === 1)

      if (!live) {
        if (lastCanvasVisible !== false) {
          lastCanvasVisible = false
          cv.style.visibility = 'hidden'
          cv.style.opacity = '0'
          lastOpacity = 0
        }
        return
      }
      if (lastCanvasVisible !== true) {
        lastCanvasVisible = true
        cv.style.visibility = 'visible'
      }
      // Contact (Funnel, restored full-duration from babf0ab/f0e78e4): the
      // canvas stays visible for the whole seam so the bars are seen
      // funnelling onto the button, fading out only over the last fifth
      // to land exactly on the button rect at t = 1. The interior is
      // pulled to the page token (renderer uBgA), so nothing lighter
      // remains behind at rest in either direction.
      const opacity =
        Z.id === 'contact' ? clamp(1 - (t - 0.8) / 0.2) : i ? 1 : clamp(t / 0.2)
      if (Math.abs(opacity - lastOpacity) > 0.004) {
        lastOpacity = opacity
        cv.style.opacity = `${opacity}`
      }

      if (!A.cards.length || !Z.cards.length) return
      const rectCache = new Map()
      const rectOf = (el) => {
        let r = rectCache.get(el)
        if (!r) {
          const b = el.getBoundingClientRect()
          r = {
            x: b.left + b.width / 2,
            y: b.top + b.height / 2,
            w: b.width,
            h: b.height,
            r: radiusMap.get(el) || 0,
          }
          rectCache.set(el, r)
        }
        return r
      }
      const a = pick(A, 'out').map(rectOf)
      const z = pick(Z, 'in').map(rectOf)
      const M = Math.pow(Math.sin(Math.PI * t), 1.25)
      // Shape slots = the ACTUAL departing/arriving boxes, paired 1:1.
      // The old mapping always filled all 8 shader slots by clamping
      // the index into each side's card list, duplicating single-box
      // scenes (Hero, About, Contact button) into up to 8 near-identical
      // capsules with per-slot stagger — the stacked horizontal
      // outlines. Now: N = max(len(a), len(z)) real shapes (1 for
      // hero/about/contact seams, = card count for work/experience/
      // skills/certificates), remaining slots parked far offscreen with
      // zero radius so the SDF union ignores them. Endpoints are exact
      // (k = 0/1 reproduce source/destination rects) and move() is
      // unchanged, returning to exact geometry at m = 0.
      const N = Math.max(1, Math.min(8, Math.max(a.length, z.length)))
      const shapeRects = []
      for (let j = 0; j < 8; j++) {
        if (j >= N) {
          B.set([-10000, -10000, 0, 0], j * 4)
          Rad[j] = 0
          continue
        }
        const p = a[Math.min(j, a.length - 1)]
        const q = z[Math.min(j, z.length - 1)]
        const k = clamp((t - j * 0.025) / 0.82)
        const e = ease(k)
        const r = {}
        for (const n in p) r[n] = lerp(p[n], q[n], e)
        Z.move?.(r, Math.sin(Math.PI * k), j, q)
        shapeRects[j] = r
        B.set([r.x, r.y, Math.max(r.w, 2) / 2, Math.max(r.h, 2) / 2], j * 4)
        Rad[j] = Math.max(0, Math.min(r.r, r.w / 2, r.h / 2))
      }
      // Beads: fewer (6, shader slots 6-11 parked), smaller, hugging
      // their own shape's bounds (radius capped relative to the shape
      // instead of 0.38 * max(w,h), which threw a 1160px-wide hero box's
      // beads ~440px off-shape across the text). Deterministic in t,
      // so reversing scroll retraces the same orbit; size follows M
      // (morph intensity), vanishing at rest.
      for (let j = 0; j < 12; j++) {
        if (j >= 6 || !shapeRects.length) {
          D.set([0, 0, 0], j * 3)
          continue
        }
        const s = shapeRects[j % shapeRects.length]
        const g = t * 6.283 + j * 1.7
        const rad = Math.min(Math.max(s.w, s.h) * 0.22, 110)
        D.set([s.x + Math.cos(g) * rad * 0.7, s.y + Math.sin(g) * rad * 0.45, M * (j % 2 ? 2.5 : 4)], j * 3)
      }
      renderer.draw({ M, S: t, K: Z.k, BgA: Z.id === 'contact' ? 1 : 0, B, Rad, D, P: ptr })
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'mouse') {
        ptr[0] = e.clientX
        ptr[1] = e.clientY
        ptr[2] = 1
      }
    }
    const onPointerLeave = () => {
      ptr[2] = 0
    }
    const onContextLost = (e) => {
      e.preventDefault()
      lost = true
      fallbackRef.current?.('WebGL2 context lost')
    }

    measure()
    if (document.fonts?.ready) document.fonts.ready.then(measure)
    // Re-measure once images (certificate badges) have loaded too, so card
    // registration/rects/radii reflect the settled layout, not just fonts.
    window.addEventListener('load', measure)
    tick()
    gsap.ticker.add(tick)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', measure)
    cv.addEventListener('webglcontextlost', onContextLost)

    return () => {
      disposed = true
      clearMorphEntries()
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('load', measure)
      window.removeEventListener('resize', measure)
      cv.removeEventListener('webglcontextlost', onContextLost)
      untouchAll()
      setShells(false)
      surface.forEach((rec, el) => {
        el.style.background = rec.bg
      })
      surface.clear()
      boxEls.forEach((b) => {
        if (!b) return
        b.style.visibility = ''
        b.style.pointerEvents = ''
        b.removeAttribute('inert')
        b.removeAttribute('aria-hidden')
      })
      COMPONENTS[2].cards?.forEach((el) => {
        el.style.visibility = ''
      })
      cv.style.opacity = ''
      cv.style.visibility = ''
      try {
        renderer.dispose()
      } catch {
        // Context may already be lost; disposal must never throw.
      }
    }
  }, [])

  const registerBox = (s) => (el) => {
    boxRefs.current[s] = el
  }

  const go = (e, href) => {
    e.preventDefault()
    navigateTo(href)
  }

  return (
    <div ref={trackRef} id="cm-track" className="relative h-[300vh] w-full bg-bg">
      {/* Resting menu anchors — navigateTo resolves data-morph-anchor to its doc top */}
      <div ref={(el) => { anchorRefs.current[0] = el }} id="top" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />
      <div ref={(el) => { anchorRefs.current[1] = el }} id="about" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />

      {/* Shared WebGL2 glass canvas, behind page backgrounds' content layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
        style={{ zIndex: -1, opacity: 0, visibility: 'hidden' }}
      />

      <div id="cm-stage" className="pointer-events-none sticky top-0 z-30 h-[100vh] w-full overflow-hidden">
        <div ref={textRef} id="cm-text" className="pointer-events-none relative z-30 h-full w-full">
          {/* Scene 0: Hero */}
          <section ref={registerBox(0)} data-morph-card="hero" aria-labelledby="hero-heading" className="cm-box cm-big">
            <h1 id="hero-heading" aria-label={HERO_TITLE} className="cm-h max-w-[11ch]">
              <MaskedWords text={HERO_TITLE} />
            </h1>
            <div className="cm-sub mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                onClick={(e) => go(e, '#projects')}
                className="group inline-flex items-center gap-3 bg-fg px-5 py-3 text-sm font-medium text-bg transition-colors duration-300 hover:bg-surface hover:text-fg md:px-6"
              >
                View selected work
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">
                  ↓
                </span>
              </a>
              <a
                href={profile.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-3 border border-line-strong px-5 py-3 text-sm text-fg transition-colors duration-300 hover:border-fg md:px-6"
              >
                Résumé
                <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  ↗
                </span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              {/* Nested in .cm-sub so seam touch-fades inherit to it; it hides
                  itself after 40px of scrolling, before any seam starts. */}
              <ScrollCue className="absolute bottom-5 left-1/2 -translate-x-1/2" />
            </div>
          </section>

          {/* Scene 1: About */}
          <section ref={registerBox(1)} data-morph-card="about" aria-labelledby="about-title" className="cm-box cm-about">
            <h2 id="about-title" aria-label={ABOUT_STATEMENT} className="cm-h max-w-[30ch]">
              <MaskedWords text={ABOUT_STATEMENT} />
            </h2>
            <dl className="cm-sub mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 lg:grid-cols-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="mono text-muted">{fact.label}</dt>
                  <dd className="mt-1 text-sm text-fg md:text-[0.95rem]">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
