# REFERENCES-3D — what "curated" means here

Researched before building the field system (Sept 2026). Rule derived from
all three sources: **one deliberate 3D idea per page, invisible chrome
around it, custom shading or it reads templated.**

## bruno-simon.com (fetched live)

- A full WebGL world (now WebGPU renderer) IS the portfolio; UI is
  near-invisible chrome (tiny option panels, title card). Restraint lives in
  the UI, not the 3D.
- Ships a Low/High quality toggle + audio toggle + respawn. Takeaway for us:
  our `useDeviceCapability` / `prefers-reduced-motion` gates are the same
  idea, and the hero piece must carry the signature while header/menu stay
  minimal (hence the solid+hairline header rebuild, no competing effects).

## shadertoy idioms (noise fields, gradient meshes, particle flow)

- Premium feel comes from custom fragment shaders (fbm noise, domain-warped
  gradients, cursor-advected particles), never stock geometry with default
  materials. This is the line between "curated" and "get-started-guide 3D".
- Applied: every placement in the field system is GLSL-first (fbm phosphor
  field). No sphere/torus/cube, no MeshStandardMaterial defaults.

## react-three-fiber (pmndrs docs, verified v9 + React 19)

- Declarative per-placement `<Canvas>` components with own state, `useFrame`
  for scroll/cursor damping, `frameloop="demand"` for anything not
  continuously animated. Applied to all accent canvases + ambient layer.
- drei used sparingly (helpers only, custom materials on top) — never
  default-shaded drei primitives as visible content.

## Premium vs. templated rubric (enforced per commit)

1. Custom GLSL on every visible surface. 2. Palette graded to the site
   (near-black + `#d2ff00`, luminance-capped so text contrast never drops).
3. Scroll/cursor integration on every placement. 4. One idea per placement,
   same shader family everywhere.
