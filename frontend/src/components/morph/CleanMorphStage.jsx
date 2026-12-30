import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { navigateTo } from '@/lib/lenis'
import { scrollState } from '@/lib/scroll-state'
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
// C2-continuous quintic smootherstep: zero velocity AND zero acceleration
// at endpoints so ultra-slow crawling has no kinks or snapping.
const ease = (t) => {
  const x = clamp(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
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
    const chromeTouched = new Map()
    const surface = new Map()
    const boxState = new Map()
    let lastMeasureH = 0
    let resizeRaf = 0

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
        op: el.style.opacity,
        borders: (borderMap.get(el) || []).map((a) => [a, a.style.borderColor]),
        pe: el.style.pointerEvents,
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
      el.style.opacity = rec.op
      rec.borders.forEach(([a, bc]) => {
        a.style.borderColor = bc
      })
      el.style.pointerEvents = rec.pe
    }

    const touchChrome = (el) => {
      if (chromeTouched.has(el)) return
      chromeTouched.set(el, { op: el.style.opacity, lastV: -1 })
    }

    const untouchChrome = (el) => {
      const rec = chromeTouched.get(el)
      if (!rec) return
      chromeTouched.delete(el)
      el.style.opacity = rec.op
    }

    const untouchAll = () => {
      ;[...touched.keys()].forEach(untouch)
      ;[...chromeTouched.keys()].forEach(untouchChrome)
    }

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
        c.chromeEls = (c.chrome || []).flatMap((sel) => [...document.querySelectorAll(sel)])
        c.cards.forEach((el) => {
          radiusMap.set(el, c.radius ?? computedRadius(el))
        })
      })
      lastMeasureH = mainEl ? mainEl.scrollHeight : document.documentElement.scrollHeight

      // Precompute each card's transparent-surface list (itself and ancestors
      // with backgrounds; descendants are hidden by direct-child opacity)
      // so seam transitions never read computed styles mid-frame.
      const footerEl = document.getElementById('contact')
      const rootEl = document.getElementById('root')
      const isShellStop = (anc) =>
        !anc ||
        anc === mainEl ||
        anc === footerEl ||
        anc === rootEl ||
        anc === document.body ||
        anc === document.documentElement
      bgMap.clear()
      borderMap.clear()
      COMPONENTS.forEach((c) =>
        c.cards.forEach((el) => {
          const list = []
          if (hasBg(el)) list.push(el)
          let anc = el.parentElement
          while (!isShellStop(anc) && list.length < 60) {
            if (hasBg(anc)) list.push(anc)
            anc = anc.parentElement
          }
          bgMap.set(el, list.length ? list : [el])
          const borders = []
          let banc = el.parentElement
          while (!isShellStop(banc)) {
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
        const entryTop = headingEl ? Math.min(inTopDoc, topOf(headingEl)) : inTopDoc
        const start = Math.min(outBottomDoc - H * 0.45, entryTop - H)
        const cap = Math.min(headingEl ? topOf(headingEl) - 95 : Infinity, maxScroll)
        const endV = Math.min(inTopDoc - H * 0.3, cap)
        return seq(start, endV, prevEnd, cap)
      }
      const projectsSec = document.getElementById('projects')
      let prevEnd = -1
      const eAbout = seq(H * 0.3, H * 0.8, prevEnd)
      prevEnd = eAbout.end
      // About->Work: start at top-1.0H so the Projects heading and first
      // card never enter the viewport before the morph begins; travel
      // 0.7H to top-0.3H.
      const eWork = flow(projectsSec, 1.0, prevEnd)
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
      const btnFixedTop = btnEl ? Math.max(0, btnEl.getBoundingClientRect().top) : 112
      // On desktop the fixed footer sits beneath .has-footer-reveal; the
      // button becomes visibly uncovered at scrollY >= maxScroll - btnFixedTop.
      // Finish the Funnel seam just after the button clears the page edge so
      // the fading canvas hands off onto the real visible button instead of
      // vanishing while the button is still covered.
      const btnUncoverY = Math.max(0, maxScroll - btnFixedTop)
      const eContact = seq(
        bottomOf(lastOf('[data-cert-tile]')) - H * 0.45,
        Math.min(maxScroll, btnUncoverY + 24),
        prevEnd,
        maxScroll,
      )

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
        projects: { ...eWork, landing: sectionLanding(projectsSec, eWork, '[data-stack-card]') },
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

    // Idempotent rest reconciliation for instant programmatic teleports and
    // skipped multi-seam flings: restores every touched card, chrome node,
    // Project card visibility, Hero/About box state, and hides the canvas.
    const forceRestState = (yOverride) => {
      liveTracked = -1
      untouchAll()
      setShells(false)
      const work = COMPONENTS[2]
      if (work?.cards) {
        work.cards.forEach((el) => {
          el.style.visibility = ''
        })
      }
      COMPONENTS.forEach((c, idx) => {
        c.cards?.forEach((el) => {
          el.style.opacity = ''
          if (idx >= 2) el.style.pointerEvents = ''
        })
        c.chromeEls?.forEach((el) => {
          el.style.opacity = ''
        })
      })
      const sy =
        typeof yOverride === 'number'
          ? yOverride
          : scrollState.limit > 1
            ? scrollState.scroll
            : window.scrollY || window.pageYOffset || 0
      let goal = 0
      for (let n = 1; n < COMPONENTS.length; n++) {
        const e = COMPONENTS[n].entry
        if (e) goal += clamp((sy - e.start) / e.len)
      }
      const sm = Math.min(COMPONENTS.length - 1, goal)
      const restIdx = Math.round(sm)
      boxState.clear()
      setBox(0, sm < 1, restIdx === 0)
      setBox(1, sm > 0 && sm < 2, restIdx === 1)
      if (lastCanvasVisible !== false) {
        lastCanvasVisible = false
        cv.style.visibility = 'hidden'
        cv.style.opacity = '0'
        lastOpacity = 0
      } else {
        cv.style.visibility = 'hidden'
        cv.style.opacity = '0'
      }
    }

    const onTeleport = (e) => {
      if (disposed || lost) return
      forceRestState(e.detail?.y)
    }

    const tick = () => {
      if (lost) return
      // Hard suppression during instant programmatic navigation (0 morph frames).
      if (scrollState.teleporting) {
        if (liveTracked !== -1 || lastCanvasVisible !== false) {
          forceRestState()
        }
        return
      }
      // Read phase first (zero write-then-read layout thrash).
      // Use Lenis's sub-pixel float scroll position when active.
      const sy = scrollState.limit > 1 ? scrollState.scroll : window.scrollY || window.pageYOffset || 0

      // One global progress: integer part = component, fraction = seam.
      // Pure function of scroll position — pausing freezes the morph
      // exactly where it is, reversing retraces the same path.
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

      let aRects = null
      let zRects = null
      if (live && A.cards.length && Z.cards.length) {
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
        aRects = pick(A, 'out').map(rectOf)
        zRects = pick(Z, 'in').map(rectOf)
      }

      // Write phase: inline DOM styles + WebGL draw after all reads.
      const liveKey = live ? i : -1
      if (liveKey !== liveTracked) {
        liveTracked = liveKey
        untouchAll()
        setShells(live)
        if (live) {
          A.cards.forEach(touch)
          Z.cards.forEach(touch)
          ;(A.chromeEls || []).forEach(touchChrome)
          ;(Z.chromeEls || []).forEach(touchChrome)
        }
        // Hide non-involved Stack cards only when a seam touches the Stack.
        const work = COMPONENTS[2]
        if (work?.cards) {
          const touchesWork = live && (A === work || Z === work)
          const involved = touchesWork ? new Set([...pick(A, 'out'), ...pick(Z, 'in')]) : null
          work.cards.forEach((el) => {
            el.style.visibility = involved && !involved.has(el) ? 'hidden' : ''
          })
        }
      }
      if (live) {
        // C2 smootherstep single-layer card hand-off (opacity set ONCE on the
        // card root — subtle overlap 0.48..0.52 avoids any sterile dead zone
        // while staying crisp and whisper-soft).
        const outV = 1 - ease((t - 0.18) / 0.34)
        const inV = ease((t - 0.48) / 0.34)
        A.cards.forEach((el) => {
          const rec = touched.get(el)
          if (!rec || Math.abs(rec.lastV - outV) < 0.004) return
          rec.lastV = outV
          el.style.opacity = `${outV}`
        })
        Z.cards.forEach((el) => {
          const rec = touched.get(el)
          if (!rec || Math.abs(rec.lastV - inV) < 0.004) return
          rec.lastV = inV
          el.style.opacity = `${inV}`
        })
        ;(A.chromeEls || []).forEach((el) => {
          const rec = chromeTouched.get(el)
          if (!rec || Math.abs(rec.lastV - outV) < 0.004) return
          rec.lastV = outV
          el.style.opacity = `${outV}`
        })
        // On Contact, chrome holds the outgoing Marquee — fade it out early
        // so it never bisects the Funnel morph.
        const zChromeV = Z.id === 'contact' ? 1 - ease(t / 0.35) : inV
        ;(Z.chromeEls || []).forEach((el) => {
          const rec = chromeTouched.get(el)
          if (!rec || Math.abs(rec.lastV - zChromeV) < 0.004) return
          rec.lastV = zChromeV
          el.style.opacity = `${zChromeV}`
        })
      }

      // Hero/About resting visibility + interactivity.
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

      // Velocity-adaptive attenuation: full liquid-glass fidelity at slow &
      // normal scroll speeds (< 1.8 vh/s); smoothly attenuated during fast
      // flings so aggressive scrolling feels snappy instead of strobing.
      const vhPerSec = scrollState.smoothedVel / Math.max(1, H)
      const velAtten = 1 - ease((vhPerSec - 1.8) / 3.7) * 0.72

      // Symmetric C2 boundary fade so DOM <-> WebGL hand-offs at t=0 and t=1
      // never pop on slow crawling.
      const enterEnv = ease(t / (i === 0 ? 0.14 : 0.1))
      const exitEnv = Z.id === 'contact' ? 1 - ease((t - 0.78) / 0.22) : 1 - ease((t - 0.9) / 0.1)
      const opacity = enterEnv * exitEnv * (0.28 + 0.72 * velAtten)
      if (Math.abs(opacity - lastOpacity) > 0.003) {
        lastOpacity = opacity
        cv.style.opacity = `${opacity}`
      }

      if (!aRects || !zRects) return
      // Symmetric bell envelope: M -> 0 strictly at t=0 and t=1 so SDF smin
      // blend radius k = M * uK vanishes identically at both boundaries.
      const M = Math.pow(Math.sin(Math.PI * t), 1.4)
      const N = Math.max(1, Math.min(8, Math.max(aRects.length, zRects.length)))
      const stagger = N > 4 ? 0.016 : 0.025
      const span = Math.max(0.7, 1 - (N - 1) * stagger)
      const nearestFrom = (arr, target) => {
        let best = arr[0]
        let bestD = Infinity
        for (let m = 0; m < arr.length; m++) {
          const dx = arr[m].x - target.x
          const dy = arr[m].y - target.y
          const d2 = dx * dx + dy * dy
          if (d2 < bestD) {
            bestD = d2
            best = arr[m]
          }
        }
        return best
      }
      const shapeRects = []
      for (let j = 0; j < N; j++) {
        const q = zRects[Math.min(j, zRects.length - 1)]
        const p =
          zRects.length > aRects.length && aRects.length > 1
            ? nearestFrom(aRects, q)
            : aRects[Math.min(j, aRects.length - 1)]
        const k = clamp((t - j * stagger) / span)
        const e = ease(k)
        const r = {
          x: lerp(p.x, q.x, e),
          y: lerp(p.y, q.y, e),
          w: lerp(p.w, q.w, e),
          h: lerp(p.h, q.h, e),
          r: lerp(p.r, q.r, e),
        }
        Z.move?.(r, Math.sin(Math.PI * k), j, q)
        shapeRects[j] = r
        B.set([r.x, r.y, Math.max(r.w, 2) / 2, Math.max(r.h, 2) / 2], j * 4)
        Rad[j] = Math.max(0, Math.min(r.r, r.w / 2, r.h / 2))
      }
      const DN = shapeRects.length ? 6 : 0
      for (let j = 0; j < DN; j++) {
        const s = shapeRects[j % shapeRects.length]
        const g = t * 6.283 + j * 1.7
        const rad = Math.min(Math.max(s.w, s.h) * 0.22, 110)
        D.set([s.x + Math.cos(g) * rad * 0.7, s.y + Math.sin(g) * rad * 0.45, M * velAtten * (j % 2 ? 2.5 : 4)], j * 3)
      }
      renderer.draw({
        M,
        S: t,
        K: Z.k,
        BgA: Z.id === 'contact' ? 1 : 0,
        Atten: velAtten,
        N,
        DN,
        B,
        Rad,
        D,
        P: ptr,
      })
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
    window.addEventListener('load', measure)
    const ro =
      typeof ResizeObserver !== 'undefined' && mainEl
        ? new ResizeObserver(() => {
            if (Math.abs(mainEl.scrollHeight - lastMeasureH) < 2) return
            if (resizeRaf) return
            resizeRaf = requestAnimationFrame(() => {
              resizeRaf = 0
              measure()
            })
          })
        : null
    ro?.observe(mainEl)
    tick()
    gsap.ticker.add(tick)
    window.addEventListener('portfolio:teleport', onTeleport)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', measure)
    cv.addEventListener('webglcontextlost', onContextLost)

    return () => {
      disposed = true
      if (resizeRaf) cancelAnimationFrame(resizeRaf)
      ro?.disconnect()
      clearMorphEntries()
      gsap.ticker.remove(tick)
      window.removeEventListener('portfolio:teleport', onTeleport)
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
