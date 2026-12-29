import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { facts, profile } from '@/lib/data'

// ---------------------------------------------------------------------------
// Clean WebGL2 SDF glass shader — verbatim core from clean-morph-reference.html
// plus uVis (Fix 1: exact #121212 Hero rest) and uAlphaMode (Fix 4: transparent
// seam overlay for Kanvora -> Skills -> Certificates -> Experience -> Contact).
// ---------------------------------------------------------------------------
const vs = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`

const fs = `#version 300 es
precision highp float;
uniform vec2 uR;uniform float uDpr,uM,uS,uVis,uAlphaMode;uniform vec4 uB[4],uRad;uniform vec3 uD[12],uP;
out vec4 o;
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec2 p){
 float k=.01+uM*72.,d=1e5;
 for(int i=0;i<4;i++)d=smin(d,box(p,uB[i],uRad[i]),k);
 for(int i=0;i<12;i++)if(uD[i].z>.5)d=smin(d,length(p-uD[i].xy)-uD[i].z,k*.6+.01);
 return d;
}
void main(){
 vec2 p=vec2(gl_FragCoord.x/uDpr,uR.y-gl_FragCoord.y/uDpr);
 float d=map(p);
 vec2 g=vec2(map(p+vec2(1,0))-d,map(p+vec2(0,1))-d);g/=max(length(g),1e-4);
 float h=clamp(-d/mix(16.,38.,uM),0.,1.);
 vec3 n=normalize(vec3(g*(1.-h),sqrt(max(h*(2.-h),.02))));
 vec3 r=reflect(vec3(0,0,-1),n);
 float fr=pow(1.-clamp(n.z,0.,1.),1.6);
 float soft=smoothstep(.2,0.,abs(r.y+.55))+.7*smoothstep(.12,0.,abs(r.x-.6));
 vec2 q=p-uP.xy;float spot=uP.z>.5?exp(-dot(q,q)/30000.):0.;
 vec3 col=vec3(mix(.125,.09,p.y/uR.y))+fr*.09+.035*spot;
 col=mix(col,vec3(.045+.62*soft+.22*fr),uM*clamp(fr*1.4+soft*.5,0.,1.));
 float sw=(p.x+p.y*.6-mix(-300.,uR.x+uR.y*.6+300.,uS))/70.;
 col+=.2*uM*exp(-sw*sw);
 vec2 sun=normalize(vec2(-.5,-.85));
 float lit=pow(max(dot(g,sun),0.),3.)+.5*pow(max(dot(-g,sun),0.),3.);
 vec3 spec=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+(p.x+p.y)/700.+uS));
 col+=(1.-smoothstep(0.,1.3,abs(d+1.)))*(.06+.34*lit+.45*spot+uM*.7*spec);
 float ring=1.-smoothstep(.2,1.4,abs(mod(d-uS*96.,24.)-12.));
 float ringA=step(3.,d)*ring*exp(-max(d,0.)/80.)*uM*.24+exp(-max(d,0.)/30.)*uM*.06;
 float shapeA=clamp(.5-d,0.,1.);
 vec3 bg=vec3(.0706)+ringA;
 vec3 solidRgb=mix(vec3(.0706),mix(bg,col,shapeA),uVis);
 vec3 seamRgb=mix(vec3(.95),col,shapeA);
 float seamA=clamp(max(shapeA,ringA),0.,1.)*uVis;
 o=mix(vec4(solidRgb,1.),vec4(seamRgb,seamA),uAlphaMode);
}`

function layoutBase(s, W, H, mfRect) {
  const m = W < 700
  const w = Math.min(W * 0.9, 1160)
  const x = (W - w) / 2
  const R = (lx, ly, lw, lh, lr) => ({ x: lx, y: ly, w: lw, h: lh, r: lr })
  if (s === 0) return [R(x, H * 0.16, w, H * 0.68, 6)]
  if (s === 1) {
    const a = w * (m ? 1 : 0.74)
    return [R((W - a) / 2, H * 0.2, a, H * 0.6, 72)]
  }
  if (mfRect && mfRect.w > 0 && mfRect.h > 0) {
    return [R(mfRect.x, mfRect.y, mfRect.w, mfRect.h, 0)]
  }
  return [R(x, 84, w, Math.min(504, H * 0.7), 0)]
}

const clamp = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const HERO_TITLE = 'I build full-stack apps and ML tools — from idea to deployment.'
const ABOUT_STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

const SCENE_COUNT = 3 // Hero (0) -> About (1) -> real MarketForge card (2)
const STEP_COUNT = SCENE_COUNT - 1

function docRect(el, sy) {
  if (!el) return null
  const prev = el.style.transform
  el.style.transform = ''
  const r = el.getBoundingClientRect()
  el.style.transform = prev
  return { x: r.left, y: r.top + sy, w: r.width, h: r.height, r: 0 }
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

/**
 * Single persistent WebGL2 glass canvas driving the entire portfolio flow:
 *   1. Hero (exact #121212 rest) -> About -> real MarketForge card (opaque)
 *   2. Seam 1: Kanvora card -> 4 Skill group panels (transparent overlay)
 *   3. Seam 2: 4 Skill groups -> Certificate tiles
 *   4. Seam 3: Certificate tiles -> Experience timeline rail
 *   5. Seam 4: Timeline end -> Contact button -> Footer
 *
 * One canvas, one GSAP ticker, zero React state per frame, targets measured
 * from real DOM rectangles on mount/resize/font load.
 */
export default function CleanMorphStage({ onFallback }) {
  const trackRef = useRef(null)
  const canvasRef = useRef(null)
  const textRef = useRef(null)
  const boxRefs = useRef([[], []])
  const anchorRefs = useRef([null, null])
  const fallbackRef = useRef(onFallback)
  fallbackRef.current = onFallback

  useEffect(() => {
    const track = trackRef.current
    const cv = canvasRef.current
    const text = textRef.current
    if (!track || !cv || !text) return

    const gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false })
    if (!gl) {
      fallbackRef.current?.('WebGL2 is not available')
      return
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    const pr = gl.createProgram()
    const shaders = []
    for (const [t, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(t)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s)
        shaders.forEach((sh) => gl.deleteShader(sh))
        gl.deleteShader(s)
        gl.deleteProgram(pr)
        fallbackRef.current?.(log || 'Shader compile failed')
        return
      }
      gl.attachShader(pr, s)
      shaders.push(s)
    }
    gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(pr)
      shaders.forEach((sh) => gl.deleteShader(sh))
      gl.deleteProgram(pr)
      fallbackRef.current?.(log || 'Program link failed')
      return
    }
    gl.useProgram(pr)

    const U = (n) => gl.getUniformLocation(pr, n)
    const u = {
      R: U('uR'),
      Dpr: U('uDpr'),
      M: U('uM'),
      S: U('uS'),
      Vis: U('uVis'),
      AlphaMode: U('uAlphaMode'),
      B: U('uB'),
      Rad: U('uRad'),
      D: U('uD'),
      P: U('uP'),
    }

    const boxes = boxRefs.current.map((row) =>
      row.filter(Boolean).map((b) => ({
        el: b,
        chars: [...b.querySelectorAll('.cm-c')],
        sub: b.lastElementChild,
      })),
    )
    const anchors = anchorRefs.current.slice()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ptr = new Float32Array([0, 0, 0])
    const B = new Float32Array(16)
    const Rad = new Float32Array(4)
    const D = new Float32Array(36)

    let L = []
    let W = 0
    let H = 0
    let dpr = 1
    let cur = null
    let last = performance.now()
    let dirty = true
    let lost = false
    let mfEl = null
    let skillEls = []
    let certEls = []
    let expSec = null
    let railEl = null
    let contactBtn = null
    let footerEl = null
    let seams = []
    let seamSmooth = [0, 0, 0, 0]
    let lastRenderedKey = ''
    let prevCanvasMode = ''

    const measure = () => {
      W = text.clientWidth || window.innerWidth
      H = text.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      gl.viewport(0, 0, cv.width, cv.height)

      const sy = window.scrollY || window.pageYOffset || 0
      mfEl = document.getElementById('project-marketforge')
      const kvEl = document.getElementById('project-kanvora')
      const skillsSec = document.getElementById('skills')
      const certsSec = document.getElementById('badges')
      expSec = document.getElementById('experience')
      railEl = document.querySelector('[data-timeline-rail]')
      contactBtn = document.getElementById('contact-morph-btn')
      footerEl = document.getElementById('contact')
      skillEls = Array.from(document.querySelectorAll('[data-skill-group]'))
      certEls = Array.from(document.querySelectorAll('[data-cert-tile]'))

      let mfRect = null
      if (mfEl) {
        const r = docRect(mfEl, sy)
        mfRect = { x: r.x, y: 84, w: r.w, h: r.h }
      }

      L = Array.from({ length: SCENE_COUNT }, (_, s) => layoutBase(s, W, H, mfRect))
      boxes.forEach((bs, s) =>
        bs.forEach(({ el: b }, i) => {
          const r = L[s][i]
          b.style.left = `${r.x}px`
          b.style.top = `${r.y}px`
          b.style.width = `${r.w}px`
          b.style.height = `${r.h}px`
        }),
      )

      const scrollMax = Math.max(1, track.offsetHeight - H)
      anchors.forEach((a, s) => {
        if (a) a.style.top = `${Math.round((s / STEP_COUNT) * scrollMax)}px`
      })

      // Measure the 4 seam transitions from real DOM element rectangles!
      seams = []
      const kvRect = docRect(kvEl, sy)
      const skillRects = skillEls.map((el) => docRect(el, sy)).filter(Boolean)
      const certRects = certEls.map((el) => docRect(el, sy)).filter(Boolean)
      const railRect = docRect(railEl, sy)
      const skillsTop = skillsSec ? docRect(skillsSec, sy).y : 0
      const certsTop = certsSec ? docRect(certsSec, sy).y : 0
      const expTop = expSec ? docRect(expSec, sy).y : 0
      const expBottom = expSec ? expTop + docRect(expSec, sy).h : 0
      const maxDocScroll = Math.max(1, document.documentElement.scrollHeight - H)

      // Seam 0: Kanvora card -> 4 Skill group panels
      if (kvRect && skillRects.length >= 4) {
        const start = Math.max(scrollMax + 80, kvRect.y + kvRect.h - H * 0.78)
        const end = Math.min(start + H * 0.9, Math.max(start + 260, skillsTop - H * 0.14))
        seams.push({
          start,
          end,
          src: [kvRect],
          dst: skillRects.slice(0, 4).map((r) => ({ ...r, r: 6 })),
          dir: 1,
          revealEls: skillEls,
        })
      }

      // Seam 1: 4 Skill group panels -> Certificate tiles
      if (skillRects.length >= 4 && certRects.length >= 4) {
        const lastSkillBottom = Math.max(...skillRects.map((r) => r.y + r.h))
        const start = Math.max(0, lastSkillBottom - H * 0.85)
        const end = Math.min(start + H * 0.9, Math.max(start + 260, certsTop - H * 0.12))
        seams.push({
          start,
          end,
          src: skillRects.slice(0, 4).map((r) => ({ ...r, r: 6 })),
          dst: certRects.slice(0, 4).map((r) => ({ ...r, r: 2 })),
          dir: -1,
          revealEls: certEls,
        })
      }

      // Seam 2: Certificate tiles -> Experience timeline rail
      if (certRects.length >= 4 && railRect) {
        const lastCertBottom = Math.max(...certRects.map((r) => r.y + r.h))
        const start = Math.max(0, lastCertBottom - H * 0.85)
        const end = Math.min(start + H * 0.9, Math.max(start + 260, expTop - H * 0.12))
        const tailCerts = certRects.slice(-4).map((r) => ({ ...r, r: 2 }))
        const targetRail = [{ x: railRect.x - 1, y: railRect.y, w: 6, h: Math.min(railRect.h, H * 0.55), r: 3 }]
        seams.push({
          start,
          end,
          src: tailCerts,
          dst: targetRail,
          dir: 1,
          revealEls: railEl ? [railEl] : [],
        })
      }

      // Seam 3: Experience timeline end -> Contact button -> Footer
      if (railRect && footerEl) {
        const btnR = contactBtn ? contactBtn.getBoundingClientRect() : null
        const footTop = H - footerEl.offsetHeight
        const btnScreen = btnR
          ? { x: btnR.left, y: btnR.top, w: btnR.width, h: btnR.height, r: Math.min(22, btnR.height / 2) }
          : { x: W / 2 - 110, y: Math.max(96, footTop + 48), w: 220, h: 48, r: 24 }
        const start = Math.max(0, expBottom - H * 0.95)
        const end = Math.min(maxDocScroll, start + H * 0.92)
        const railTip = [{ x: railRect.x - 4, y: railRect.y + railRect.h - 24, w: 12, h: 24, r: 6 }]
        seams.push({
          start,
          end,
          src: railTip,
          dst: [{ x: btnScreen.x, y: btnScreen.y, w: btnScreen.w, h: btnScreen.h, r: btnScreen.r }],
          dir: -1,
          isContactSeam: true,
          revealEls: contactBtn ? [contactBtn] : [],
        })
      }

      cur = null
      dirty = true
    }

    const fillMorphBuffers = (srcList, dstList, t, sy, dirSign, screenSpaceDst) => {
      const at = (list, i) => list[Math.min(i, list.length - 1)]
      const swirl = (x, y, m) => {
        const q = dirSign * 0.4 * m
        const c = Math.cos(q)
        const s = Math.sin(q)
        const dx = x - W / 2
        const dy = y - H / 2
        return [W / 2 + dx * c - dy * s, H / 2 + dx * s + dy * c]
      }
      for (let i = 0; i < 4; i++) {
        const Araw = at(srcList, i)
        const Zraw = at(dstList, i)
        const Ay = Araw.y - sy
        const Zy = screenSpaceDst ? Zraw.y : Zraw.y - sy
        const k = clamp((t - i * 0.06) / 0.82)
        const m = Math.sin(Math.PI * k)
        const ex = ease(clamp(k * 1.15))
        const ey = ease(k)
        const es = ease(clamp((k - 0.08) / 0.92))
        const w = lerp(Araw.w, Zraw.w, es) * (1 - 0.24 * m)
        const h = lerp(Araw.h, Zraw.h, es) * (1 - 0.32 * m)
        const [x, y] = swirl(lerp(Araw.x + Araw.w / 2, Zraw.x + Zraw.w / 2, ex), lerp(Ay + Araw.h / 2, Zy + Zraw.h / 2, ey), m)
        B.set([x, y, w / 2, h / 2], i * 4)
        Rad[i] = Math.min(lerp(Araw.r || 0, Zraw.r || 0, es) + 90 * m, Math.max(1, w / 2), Math.max(1, h / 2))
      }
      for (let j = 0; j < 12; j++) {
        const k = ease(t)
        const m = Math.sin(Math.PI * k)
        const g = (j / 12) * Math.PI * 2 + dirSign * k * 2.4
        D.set([W / 2 + Math.cos(g) * m * W * 0.43, H / 2 + Math.sin(g) * m * H * 0.41, m * (j % 2 ? 5 : 11)], j * 3)
      }
    }

    const updateTopStage = (p) => {
      const n = STEP_COUNT
      const a = Math.min(n - 1, Math.floor(p * n))
      const t = clamp((p * n - a - 0.18) / 0.64)
      const S = t
      const M = Math.pow(Math.sin(Math.PI * t), 0.8) || 0
      const Vis = a === 0 ? ease(clamp(t / 0.25)) : 1

      const at = (s, i) => L[s][Math.min(i, L[s].length - 1)]
      const swirl = (x, y, m) => {
        const q = (a % 2 ? -1 : 1) * 0.4 * m
        const c = Math.cos(q)
        const s = Math.sin(q)
        const dx = x - W / 2
        const dy = y - H / 2
        return [W / 2 + dx * c - dy * s, H / 2 + dx * s + dy * c]
      }
      for (let i = 0; i < 4; i++) {
        const A = at(a, i)
        const Z = at(a + 1, i)
        const k = clamp((t - i * 0.06) / 0.82)
        const m = Math.sin(Math.PI * k)
        const ex = ease(clamp(k * 1.15))
        const ey = ease(k)
        const es = ease(clamp((k - 0.08) / 0.92))
        const w = lerp(A.w, Z.w, es) * (1 - 0.24 * m)
        const h = lerp(A.h, Z.h, es) * (1 - 0.32 * m)
        const [x, y] = swirl(lerp(A.x + A.w / 2, Z.x + Z.w / 2, ex), lerp(A.y + A.h / 2, Z.y + Z.h / 2, ey), m)
        B.set([x, y, w / 2, h / 2], i * 4)
        Rad[i] = Math.min(lerp(A.r, Z.r, es) + 90 * m, w / 2, h / 2)
      }
      for (let j = 0; j < 12; j++) {
        const k = ease(t)
        const m = Math.sin(Math.PI * k)
        const g = (j / 12) * Math.PI * 2 + (a % 2 ? -1 : 1) * k * 2.4
        D.set([W / 2 + Math.cos(g) * m * W * 0.43, H / 2 + Math.sin(g) * m * H * 0.41, m * (j % 2 ? 5 : 11)], j * 3)
      }

      boxes.forEach((bs, s) =>
        bs.forEach(({ el: b, chars, sub }, i) => {
          const d = i * 0.04
          const v = s === a ? 1 - clamp((t - d) / 0.22) : s === a + 1 ? clamp((t - 0.74 - d) / 0.18) : 0
          const dir = s === a ? -1 : 1
          b.style.visibility = v ? 'visible' : 'hidden'
          if (v <= 0.65) {
            b.setAttribute('inert', '')
            b.setAttribute('aria-hidden', 'true')
            b.style.pointerEvents = 'none'
          } else {
            b.removeAttribute('inert')
            b.removeAttribute('aria-hidden')
            b.style.pointerEvents = 'auto'
          }
          if (!v) return
          for (let j = 0; j < chars.length; j++) {
            const q = ease(clamp(v * 1.6 - (j / chars.length) * 0.6))
            chars[j].style.transform = `translateY(${(1 - q) * dir * 130}%)`
          }
          if (sub) {
            sub.style.opacity = `${clamp(v * 2 - 1)}`
            sub.style.transform = `translateY(${(1 - v) * dir * 24}px)`
          }
        }),
      )

      if (mfEl) {
        const mfReveal = a === 1 ? clamp((p - 0.975) / 0.025) : 0
        if (p >= 0.995) {
          mfEl.style.opacity = '1'
          mfEl.style.pointerEvents = 'auto'
        } else if (mfReveal <= 0.001) {
          mfEl.style.opacity = '0'
          mfEl.style.pointerEvents = 'none'
        } else {
          mfEl.style.opacity = `${ease(mfReveal)}`
          mfEl.style.pointerEvents = mfReveal > 0.6 ? 'auto' : 'none'
        }
      }
      return { M, S, Vis }
    }

    const hideTopBoxes = () => {
      boxes.forEach((row) =>
        row.forEach(({ el: b }) => {
          b.style.visibility = 'hidden'
          b.setAttribute('inert', '')
          b.setAttribute('aria-hidden', 'true')
          b.style.pointerEvents = 'none'
        }),
      )
      if (mfEl) {
        mfEl.style.opacity = '1'
        mfEl.style.pointerEvents = 'auto'
      }
    }

    const setCanvasMode = (mode) => {
      if (mode === prevCanvasMode) return
      prevCanvasMode = mode
      if (mode === 'hidden') {
        cv.style.visibility = 'hidden'
      } else if (mode === 'top') {
        cv.style.visibility = 'visible'
        cv.style.zIndex = '5'
      } else {
        cv.style.visibility = 'visible'
        cv.style.zIndex = '25'
      }
    }

    const tick = () => {
      if (lost) return
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const sy = window.scrollY || window.pageYOffset || 0
      const scrollMax = Math.max(1, track.offsetHeight - window.innerHeight)

      // 1. Top opaque stage: Hero -> About -> MarketForge
      const inTop = sy <= scrollMax + 2
      if (inTop) {
        let target = clamp(-track.getBoundingClientRect().top / scrollMax)
        if (still.matches) target = Math.round(target * STEP_COUNT) / STEP_COUNT
        const next = cur === null || still.matches ? target : cur + (target - cur) * (1 - Math.exp(-8 * dt))
        const moved = cur === null || Math.abs(next - cur) > 2e-6
        if (moved) {
          cur = next
          dirty = true
        }
        const handoff = cur >= 0.99
        if (handoff) {
          updateTopStage(1)
          setCanvasMode('hidden')
        } else {
          setCanvasMode('top')
          if (dirty) {
            dirty = false
            const { M, S, Vis } = updateTopStage(cur)
            gl.uniform2f(u.R, W, H)
            gl.uniform1f(u.Dpr, dpr)
            gl.uniform1f(u.M, M)
            gl.uniform1f(u.S, S)
            gl.uniform1f(u.Vis, Vis)
            gl.uniform1f(u.AlphaMode, 0)
            gl.uniform4fv(u.B, B)
            gl.uniform4fv(u.Rad, Rad)
            gl.uniform3fv(u.D, D)
            gl.uniform3fv(u.P, ptr)
            gl.clearColor(0.0706, 0.0706, 0.0706, 1)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
          }
        }
        return
      }

      // Past top stage: keep Hero/About hidden & MarketForge fully live.
      if (cur !== 1) {
        cur = 1
        hideTopBoxes()
      }

      // 2. Check the 4 transparent seam morphs (Kanvora->Skills->Certs->Exp->Contact).
      let activeIdx = -1
      const alpha = 1 - Math.exp(-8 * dt)
      for (let i = 0; i < seams.length; i++) {
        const sm = seams[i]
        const target = clamp((sy - sm.start) / Math.max(1, sm.end - sm.start))
        seamSmooth[i] += (target - seamSmooth[i]) * alpha
        const st = Math.abs(target - seamSmooth[i]) < 1e-4 ? target : seamSmooth[i]
        // Reveal target real HTML elements smoothly as glass lands (never blank at rest).
        if (sm.revealEls?.length) {
          const rev = clamp((st - 0.52) / 0.44)
          sm.revealEls.forEach((el) => {
            el.style.opacity = sy < sm.start ? '0.0' : st >= 0.96 || sy >= sm.end ? '1' : `${ease(rev)}`
          })
        }
        if (st > 0.02 && st < 0.98) {
          activeIdx = i
        }
      }

      if (activeIdx === -1) {
        setCanvasMode('hidden')
        return
      }

      const sm = seams[activeIdx]
      const t = seamSmooth[activeIdx]
      const M = Math.pow(Math.sin(Math.PI * t), 0.8) || 0
      const seamVis = ease(clamp(t / 0.14)) * ease(clamp((1 - t) / 0.14))
      const renderKey = `${activeIdx}:${Math.round(sy)}:${Math.round(t * 500)}:${ptr[0]}:${ptr[1]}:${ptr[2]}`
      setCanvasMode('seam')
      if (renderKey === lastRenderedKey) return
      lastRenderedKey = renderKey

      fillMorphBuffers(sm.src, sm.dst, t, sy, sm.dir, Boolean(sm.isContactSeam))
      gl.uniform2f(u.R, W, H)
      gl.uniform1f(u.Dpr, dpr)
      gl.uniform1f(u.M, M)
      gl.uniform1f(u.S, t)
      gl.uniform1f(u.Vis, seamVis)
      gl.uniform1f(u.AlphaMode, 1)
      gl.uniform4fv(u.B, B)
      gl.uniform4fv(u.Rad, Rad)
      gl.uniform3fv(u.D, D)
      gl.uniform3fv(u.P, ptr)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'mouse' && !still.matches) {
        ptr[0] = e.clientX
        ptr[1] = e.clientY
        ptr[2] = 1
        dirty = true
      }
    }
    const onPointerLeave = () => {
      ptr[2] = 0
      dirty = true
    }
    const onContextLost = (e) => {
      e.preventDefault()
      lost = true
      fallbackRef.current?.('WebGL2 context lost')
    }

    measure()
    if (document.fonts?.ready) document.fonts.ready.then(measure)
    tick()
    gsap.ticker.add(tick)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', measure)
    cv.addEventListener('webglcontextlost', onContextLost)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', measure)
      cv.removeEventListener('webglcontextlost', onContextLost)
      if (mfEl) {
        mfEl.style.opacity = ''
        mfEl.style.pointerEvents = ''
      }
      ;[...skillEls, ...certEls, railEl, contactBtn].filter(Boolean).forEach((el) => {
        el.style.opacity = ''
      })
      gl.useProgram(null)
      shaders.forEach((s) => gl.deleteShader(s))
      gl.deleteProgram(pr)
    }
  }, [])

  const registerBox = (s, i) => (el) => {
    boxRefs.current[s][i] = el
  }

  const go = (e, href) => {
    e.preventDefault()
    scrollTo(href)
  }

  return (
    <div ref={trackRef} id="cm-track" className="relative h-[360vh] w-full bg-bg">
      {/* Resting menu anchors — lenis scrollTo uses offset 0 for data-morph-anchor */}
      <div ref={(el) => { anchorRefs.current[0] = el }} id="top" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />
      <div ref={(el) => { anchorRefs.current[1] = el }} id="about" data-morph-anchor aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-px" />

      {/* SINGLE persistent WebGL2 canvas across the ENTIRE page */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
        style={{ zIndex: 5 }}
      />

      <div id="cm-stage" className="sticky top-0 h-[100vh] w-full overflow-hidden">
        <div ref={textRef} id="cm-text" className="relative z-30 h-full w-full">
          {/* Scene 0: Hero */}
          <section ref={registerBox(0, 0)} aria-labelledby="hero-heading" className="cm-box cm-big">
            <h1 id="hero-heading" aria-label={HERO_TITLE} className="cm-h max-w-[18ch]">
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
            </div>
          </section>

          {/* Scene 1: About */}
          <section ref={registerBox(1, 0)} aria-labelledby="about-title" className="cm-box cm-about">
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
