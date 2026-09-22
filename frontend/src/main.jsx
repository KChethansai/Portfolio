import './lib/gsap.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ScrollTrigger } from './lib/gsap.js'
import './index.css'
import App from './App.jsx'

// Lazy sections + web fonts shift layout after first paint — refresh
// triggers once ready, then re-apply hash target if the browser missed it.
const settle = () => {
  ScrollTrigger.refresh()
  const id = location.hash.slice(1)
  if (!id) return
  const target = document.getElementById(id)
  if (!target) return
  const top = target.getBoundingClientRect().top + scrollY
  if (Math.abs(scrollY - top) > 4) target.scrollIntoView()
  ScrollTrigger.refresh()
}
if (document.fonts?.ready) document.fonts.ready.then(() => requestAnimationFrame(settle))
window.addEventListener('load', () => requestAnimationFrame(settle))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
