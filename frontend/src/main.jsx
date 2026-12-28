import './lib/gsap.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ScrollTrigger } from './lib/gsap.js'
import { initLenis, scrollTo } from './lib/lenis.js'
import './index.css'
import App from './App.jsx'

initLenis()

const refresh = () => {
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

if (document.fonts?.ready) document.fonts.ready.then(refresh)
window.addEventListener('load', () => {
  refresh()
  const id = window.location.hash.slice(1)
  if (!id) return
  const el = document.getElementById(id)
  if (!el) return
  window.setTimeout(() => scrollTo(el), 120)
})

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
