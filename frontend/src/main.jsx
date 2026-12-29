import './lib/gsap.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ScrollTrigger } from './lib/gsap.js'
import { initLenis, navigateTo } from './lib/lenis.js'
import './index.css'
import App from './App.jsx'

initLenis()

// Hash landings are owned by navigateTo (below), not the browser's
// anchor jump: manual restoration keeps a reload deterministic once
// fonts/morph measurement have settled the layout.
try {
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
} catch {
  // Unsupported: the load handler below still corrects the position.
}

const refresh = () => {
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

if (document.fonts?.ready) document.fonts.ready.then(refresh)

// Initial-load hash: wait for real layout signals (window load +
// fonts), then land immediately on the section's resting position via
// the central navigator. No fixed timeout guessing at readiness; an
// immediate landing behind the preloader is invisible and the
// scroll-linked morph state is a pure function of scrollY, so the
// resting state is exact. force-scroll bypasses the preloader's
// scroll lock.
function landOnInitialHash() {
  const id = window.location.hash.slice(1)
  if (!id) return
  const el = document.getElementById(id)
  if (!el) return
  const go = () =>
    requestAnimationFrame(() => navigateTo(el, { immediate: true, updateHash: false }))
  if (document.fonts?.ready) {
    document.fonts.ready.then(go, go)
  } else {
    go()
  }
}

if (document.readyState === 'complete') {
  refresh()
  landOnInitialHash()
} else {
  window.addEventListener(
    'load',
    () => {
      refresh()
      landOnInitialHash()
    },
    { once: true },
  )
}

// Browser back/forward and manual hash edits: route through the same
// central navigator. pushState itself emits neither event, so in-page
// navigation never loops back into here. Traversal emits popstate and
// (when the fragment changes) hashchange — possibly both for one
// traversal — so both listeners call one handler, and navigateTo
// dedupes a request for the destination already in flight instead of
// restarting it (no competing Lenis operations, no duplicate entries:
// history navigations never pushState, updateHash stays false).
function onHistoryNavigation() {
  const id = window.location.hash.slice(1)
  if (!id) {
    navigateTo(0, { updateHash: false })
    return
  }
  const el = document.getElementById(id)
  if (el) navigateTo(el, { updateHash: false })
}
window.addEventListener('popstate', onHistoryNavigation)
window.addEventListener('hashchange', onHistoryNavigation)

let resizeTimer = 0
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(refresh, 180)
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
