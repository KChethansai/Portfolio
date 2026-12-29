import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { scrollTo } from '@/lib/lenis'
import { facts, profile } from '@/lib/data'

// ---------------------------------------------------------------------------
// VERBATIM shaders from clean-morph-reference.html — with uVis so Hero
// surface blends directly from exact #121212 (Fix 1).
// ---------------------------------------------------------------------------
const vs = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`

const fs = `#version 300 es
precision highp float;
uniform vec2 uR;uniform float uDpr,uM,uS,uVis;uniform vec4 uB[4],uRad;uniform vec3 uD[12],uP;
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
 vec3 bg=vec3(.0706)+step(3.,d)*ring*exp(-max(d,0.)/80.)*uM*.24+exp(-max(d,0.)/30.)*uM*.06;
 o=vec4(mix(vec3(.0706),mix(bg,col,clamp(.5-d,0.,1.)),uVis),1);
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
  // Scene 2 target: the REAL MarketForge HTML card rectangle measured directly!
  if (mfRect && mfRect.w > 0 && mfRect.h > 0) {
    return [R(mfRect.x, mfRect.y, mfRect.w, mfRect.h, 0)]
  }
  return [R(x, 96, w, Math.min(540, H * 0.68), 0)]
}

const clamp = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

const HERO_TITLE = 'I build full-stack apps and ML tools — from idea to deployment.'
const ABOUT_STATEMENT =
  'Computer Science (Data Science) student at Anurag University, Hyderabad (CGPA 8.91). I ship full-stack MERN apps and ML-powered tools — real-time collaboration, live market data, and a disease model covering 150+ conditions.'

const SCENE_COUNT = 3 // Hero (0) -> About (1) -> real MarketForge card (2)
const STEP_COUNT = SCENE_COUNT - 1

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
 * Fix 2: Clean WebGL2 glass morph for Hero -> About -> REAL MarketForge card.
 * - Hero surface is born from #121212 (uVis 0 -> 1).
 * - About panel morphs directly into MarketForge's REAL measured DOM rect.
 * - The moment the morph finishes (p >= 0.995), the real HTML MarketForge
 *   card sits pixel-on-pixel at that exact spot with zero flash, jump, or gap.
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

    const gl = cv.getContext('webgl2', { antialias: false })
    if (!gl) {
      fallbackRef.current?.('WebGL2 is not available')
      return
    }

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
    let M = 0
    let S = 0
    let Vis = 0
    let lost = false
    let mfEl = null
    let mfHandoffHidden = false

    const measure = () => {
      W = text.clientWidth || window.innerWidth
      H = text.clientHeight || window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      gl.viewport(0, 0, cv.width, cv.height)

      // Measure the REAL MarketForge card's dimensions (its sticky resting top is 96px = 6rem).
      mfEl = document.getElementById('project-marketforge')
      let mfRect = null
      if (mfEl) {
        const prevTr = mfEl.style.transform
        mfEl.style.transform = ''
        const r = mfEl.getBoundingClientRect()
        mfEl.style.transform = prevTr
        // Land at exact resting screen Y = 96px (6rem sticky offset of MarketForge).
        // Projects has -mt-[calc(100vh-96px)] so MarketForge sits pixel-on-pixel
        // at this exact coordinate when scrollY reaches scrollMax.
        mfRect = { x: r.left, y: 96, w: r.width, h: r.height }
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
      cur = null
      dirty = true
    }

    const update = (p) => {
      const n = STEP_COUNT
      const a = Math.min(n - 1, Math.floor(p * n))
      const rawLocal = p * n - a
      const t = clamp((rawLocal - 0.18) / 0.64)
      S = t
      M = Math.pow(Math.sin(Math.PI * t), 0.8) || 0

      // Fix 1: Hero born directly from #121212, stays 1.0 during About -> MarketForge.
      Vis = a === 0 ? ease(clamp(t / 0.25)) : 1

      // Seamless handoff to the real HTML MarketForge card as step 1 finishes
      // (p >= 0.985 = within ~30px of exact pixel alignment at y=96).
      const handoff = a === 1 && p >= 0.99
      if (handoff !== mfHandoffHidden) {
        mfHandoffHidden = handoff
        cv.style.opacity = handoff ? '0' : '1'
      }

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

      // Only Hero (s=0) and About (s=1) have text inside the stage; MarketForge
      // text is the real HTML card directly below!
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

      // Keep MarketForge hidden while scrolling up behind the glass, then reveal
      // cleanly right as it locks onto the exact glass rectangle (p >= 0.975).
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
      return M
    }

    const tick = () => {
      if (lost) return
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const scrollMax = Math.max(1, track.offsetHeight - window.innerHeight)
      const top = track.getBoundingClientRect().top
      let target = clamp(-top / scrollMax)
      if (still.matches) target = Math.round(target * STEP_COUNT) / STEP_COUNT
      const next = cur === null || still.matches ? target : cur + (target - cur) * (1 - Math.exp(-8 * dt))
      if (cur === null || Math.abs(next - cur) > 2e-6) {
        cur = next
        M = update(cur)
        dirty = true
      }
      if (dirty && !mfHandoffHidden) {
        dirty = false
        gl.uniform2f(u.R, W, H)
        gl.uniform1f(u.Dpr, dpr)
        gl.uniform1f(u.M, M)
        gl.uniform1f(u.S, S)
        gl.uniform1f(u.Vis, Vis)
        gl.uniform4fv(u.B, B)
        gl.uniform4fv(u.Rad, Rad)
        gl.uniform3fv(u.D, D)
        gl.uniform3fv(u.P, ptr)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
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

      <div id="cm-stage" className="sticky top-0 h-[100vh] w-full overflow-hidden">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full transition-opacity duration-150" />
        <div ref={textRef} id="cm-text" className="absolute inset-0 h-full w-full">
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
