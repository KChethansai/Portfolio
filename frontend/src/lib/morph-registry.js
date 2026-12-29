// Seam ranges registered by CleanMorphStage, consumed by the central
// navigator (lib/lenis.js). One source of truth: navigation lands exactly
// where the morph seams end instead of re-deriving seam geometry (which
// drifted from the stage's own calculations).
//
// entry: { start, end, landing } in absolute scroll px for a section id.
// landing = the scroll-rest position navigateTo() scrolls to, guaranteed
// at or past the seam end so a morph is never left half-played at rest.

let entries = null

export function setMorphEntries(map) {
  entries = map ? new Map(Object.entries(map)) : null
}

export function clearMorphEntries() {
  entries = null
}

export function getMorphEntry(id) {
  if (!id || !entries) return null
  return entries.get(id) ?? null
}

export function hasMorphEntries() {
  return entries !== null
}
