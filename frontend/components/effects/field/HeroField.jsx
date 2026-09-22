// HERO placement — the signature. A fullscreen custom-GLSL phosphor field
// (domain-warped fbm veins + cursor-advected glow), decorative behind the
// name/goo/CTA. No stock geometry, no default materials. Reference: the
// shadertoy idiom of noise-field centerpieces + bruno-simon's one-bold-idea
// hero with invisible surrounding chrome.
import FieldCanvas from './FieldCanvas'

export default function HeroField() {
  return <FieldCanvas seed={1.7} intensity={1} dpr={[1, 1.5]} />
}
