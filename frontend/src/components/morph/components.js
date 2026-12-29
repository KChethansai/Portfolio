// Morph component definitions, mirroring morph-set-2-reference.html:
// each component carries its markup selector plus how surfaces travel INTO
// it (`move(r, m, j)` with m = sin(pi * k)) and its renderer softness `k`.
// `work` is the existing project Stack — kept untouched (no move); only its
// first/last cards take part in the seams that touch it (in: 0, out: 2).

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
    k: 16,
    move: (r, m, j) => {
      const h = r.h
      r.h += (h / 14 - r.h) * m
      r.y += ((j - 3.5) * h) / 6 * m
      r.x += (j % 2 ? 1 : -1) * innerWidth * 0.07 * m
      r.r *= 1 - 0.8 * m
    },
    select: '[data-morph-card="about"]',
    radius: 72,
  },
  {
    id: 'work',
    name: 'Stack',
    k: 72,
    move: null,
    in: 0,
    out: 2,
    select: '[data-stack-card]',
  },
  {
    id: 'experience',
    name: 'Unfold',
    k: 24,
    move: (r, m, j) => {
      r.h += (5 - r.h) * m
      r.x += (j % 2 ? 1 : -1) * innerWidth * 0.2 * m
      r.w *= 1 - 0.25 * m
      r.y += (j - 1) * 26 * m
      r.r *= 1 - m
    },
    select: '#experience [data-timeline] article',
  },
  {
    id: 'skills',
    name: 'Cells',
    k: 72,
    move: (r, m, j) => {
      const d = 96 + (j % 2) * 28
      r.x += (innerWidth / 2 + (j - 3.5) * 92 - r.x) * m
      r.y += (innerHeight / 2 + Math.sin(j * 1.7 + m * 3) * 46 - r.y) * m
      r.w += (d - r.w) * m
      r.h += (d - r.h) * m
      r.r += (d / 2 - r.r) * m
    },
    select: '[data-skill-group]',
  },
  {
    id: 'certificates',
    name: 'Flip',
    k: 12,
    move: (r, m) => {
      r.w *= 1 - 0.95 * m
      r.h *= 1 + 0.14 * m
      r.y -= 34 * m
      r.r *= 1 - 0.7 * m
    },
    select: '[data-cert-tile]',
  },
  {
    id: 'contact',
    name: 'Funnel',
    k: 30,
    move: (r, m, j) => {
      r.x += (innerWidth / 2 - r.x) * m
      r.y += (innerHeight * 0.24 + j * innerHeight * 0.07 - r.y) * m
      r.w += (Math.min(innerWidth * 0.5, 560) - j * 62 - r.w) * m
      r.h += (18 - r.h) * m
      r.r += (9 - r.r) * m
    },
    select: '#contact-morph-btn',
  },
]
