// One shared pointer source for the hero shaders. Native cursor only — no
// custom cursor ring, no data-cursor delegation.
export const pointer = { x: 0, y: 0, active: false }

let attached = 0
let raf = 0
let lx = 0
let ly = 0

function flush() {
  raf = 0
  const { innerWidth, innerHeight } = window
  pointer.x = (lx / Math.max(1, innerWidth)) * 2 - 1
  pointer.y = (ly / Math.max(1, innerHeight)) * 2 - 1
  pointer.active = true
}

function onMove(e) {
  lx = e.clientX
  ly = e.clientY
  if (raf) return
  raf = requestAnimationFrame(flush)
}

function onLeave() {
  pointer.active = false
}

export function attachPointer() {
  if (typeof window === 'undefined') return () => {}
  attached += 1
  if (attached > 1) {
    return () => {
      attached -= 1
    }
  }
  window.addEventListener('mousemove', onMove, { passive: true })
  window.addEventListener('touchmove', onMove, { passive: true })
  document.documentElement.addEventListener('mouseleave', onLeave)
  return () => {
    attached -= 1
    if (attached > 0) return
    if (raf) cancelAnimationFrame(raf)
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('touchmove', onMove)
    document.documentElement.removeEventListener('mouseleave', onLeave)
  }
}
