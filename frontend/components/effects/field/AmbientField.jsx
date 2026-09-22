// AMBIENT placement — a persistent, very subtle phosphor wash fixed behind
// the whole page. Same shader family at low intensity, slow scroll-reactive
// drift; luminance-capped so text contrast never drops. Sections render on
// transparent backgrounds so the wash shows through everywhere. Reference:
// shadertoy gradient-mesh ambience + bruno-simon's always-on world behind
// minimal UI.
import FieldCanvas from './FieldCanvas'

export default function AmbientField() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <FieldCanvas seed={4.2} intensity={0.35} dpr={1} />
    </div>
  )
}
