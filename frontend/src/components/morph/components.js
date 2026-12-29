// Morph component definitions, mirroring morph-set-2-reference.html:
// each component carries its markup selector plus how surfaces travel INTO
// it (`move(r, m, j)` with m = sin(pi * k)) and its renderer softness `k`.
// Amplitudes are damped from the reference for a calmer feel; every move
// still returns the exact card rect at m = 0, so seam endpoints match.
// `work` is the project Stack: it lends its first/last cards to the seams
// that touch it (in: 0, out: 2) and has no move of its own.

export const COMPONENTS = [
  {
    id: 'hero',
    name: 'Hero',
    k: 0,
    move: null,
    select: '[data-morph-card="hero"]',
    radius: 6,
  },
  {
    id: 'about',
    name: 'Shutter',
    k: 10,
    // Shutter, damped for composition: the live shape is ONE box (see
    // CleanMorphStage slot mapping), so the old per-j vertical fan-out
    // (±3.5/8 of height) only ever applied its j=0 slice — a shape torn
    // to a sliver at the top and flung sideways. The travelling shape
    // now stays a coherent box: it narrows moderately mid-flight and
    // settles back to exact About geometry at m = 0.
    move: (r, m) => {
      const h = r.h
      r.h += (h * 0.45 - r.h) * m
      r.r *= 1 - 0.35 * m
    },
    select: '[data-morph-card="about"]',
    radius: 72,
  },
  {
    id: 'work',
    name: 'Stack',
    k: 36,
    move: null,
    in: 0,
    out: 2,
    select: '[data-stack-card]',
  },
  {
    id: 'experience',
    name: 'Unfold',
    k: 16,
    move: (r, m, j) => {
      r.h += (8 - r.h) * m
      r.x += (j % 2 ? 1 : -1) * innerWidth * 0.09 * m
      r.w *= 1 - 0.14 * m
      r.y += (j - 1) * 14 * m
      r.r *= 1 - 0.7 * m
    },
    select: '#experience [data-timeline] article',
    chrome: ['#experience [data-timeline-rail]', '#experience [data-timeline-progress]'],
  },
  {
    id: 'skills',
    name: 'Cells',
    k: 36,
    move: (r, m, j) => {
      const d = 128 + (j % 2) * 28
      r.x += (innerWidth / 2 + (j - 3.5) * 64 - r.x) * m
      r.y += (innerHeight / 2 + Math.sin(j * 1.7 + m * 3) * 26 - r.y) * m
      r.w += (d - r.w) * m
      r.h += (d - r.h) * m
      r.r += (d / 2 - r.r) * m
    },
    select: '[data-skill-group]',
  },
  {
    id: 'certificates',
    name: 'Flip',
    k: 14,
    move: (r, m) => {
      r.w *= 1 - 0.82 * m
      r.h *= 1 + 0.07 * m
      r.y -= 18 * m
      r.r *= 1 - 0.45 * m
    },
    select: '[data-cert-tile]',
  },
  {
    id: 'contact',
    name: 'Funnel',
    k: 20,
    move: (r, m, j, q) => {
      const bx = q ? q.x : innerWidth / 2
      const by = q ? q.y - (7 - j) * innerHeight * 0.028 : innerHeight * 0.3 + j * innerHeight * 0.045
      r.x += (bx - r.x) * m
      r.y += (by - r.y) * m
      r.w += (Math.min(innerWidth * 0.42, 460) - j * 38 - r.w) * m
      r.h += (18 - r.h) * m
      r.r += (9 - r.r) * m
    },
    select: '#contact-morph-btn',
    chrome: ['[data-marquee-chrome]'],
  },
]
