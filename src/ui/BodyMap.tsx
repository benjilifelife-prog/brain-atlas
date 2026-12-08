import type { BodyPart } from '../data/schema'
import { bodyMap, type Hemi, type Sign, type SignKind } from '../stroke/deficits'

const COLORS: Partial<Record<SignKind, string>> = { motor: '#ef5b5b', sensory: '#4da3ff', movement: '#e8c547' }

/**
 * The patient seen from the front, as on the scans: their right on the viewer's left.
 * Red = weakness, blue = numbness, both = striped, yellow outline = abnormal movement.
 */
export function BodyMap({ signs }: { signs: Sign[] }) {
  const map = bodyMap(signs)
  // x positions: patient's right is drawn on the left.
  const xs: Record<Hemi, number> = { R: -1, L: 1 }
  const fill = (h: Hemi, p: BodyPart) => {
    const k = map[h][p]
    const m = k.has('motor')
    const s = k.has('sensory')
    if (m && s) return 'url(#both)'
    if (m) return COLORS.motor
    if (s) return COLORS.sensory
    return '#2a2f37'
  }
  const stroke = (h: Hemi, p: BodyPart) => (map[h][p].has('movement') ? COLORS.movement : '#3a404a')
  const dash = (h: Hemi, p: BodyPart) => (map[h][p].has('movement') ? '3 2' : undefined)
  const sw = (h: Hemi, p: BodyPart) => (map[h][p].has('movement') ? 2.4 : 1)
  return (
    <svg className="bodymap" viewBox="-60 -8 120 168" role="img" aria-label="Body map of deficits">
      <defs>
        <pattern id="both" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={COLORS.motor} />
          <rect width="3" height="6" fill={COLORS.sensory} />
        </pattern>
      </defs>
      {(['R', 'L'] as const).map((h) => {
        const x = xs[h]
        return (
          <g key={h}>
            {/* face half */}
            <path d={`M0 2 A12 13 0 0 ${x > 0 ? 1 : 0} 0 28 Z`} fill={fill(h, 'face')} stroke={stroke(h, 'face')} strokeWidth={sw(h, 'face')} strokeDasharray={dash(h, 'face')} />
            {/* trunk half */}
            <rect x={x > 0 ? 0 : -16} y={33} width={16} height={50} rx={3} fill={fill(h, 'trunk')} stroke={stroke(h, 'trunk')} strokeWidth={sw(h, 'trunk')} strokeDasharray={dash(h, 'trunk')} />
            {/* arm */}
            <rect x={x > 0 ? 19 : -27} y={34} width={8} height={56} rx={4} fill={fill(h, 'arm')} stroke={stroke(h, 'arm')} strokeWidth={sw(h, 'arm')} strokeDasharray={dash(h, 'arm')} />
            {/* leg */}
            <rect x={x > 0 ? 2 : -13} y={86} width={11} height={68} rx={5} fill={fill(h, 'leg')} stroke={stroke(h, 'leg')} strokeWidth={sw(h, 'leg')} strokeDasharray={dash(h, 'leg')} />
            <text x={x * 48} y={10} textAnchor="middle" className="bodymap__side">
              {h}
            </text>
          </g>
        )
      })}
      <line x1="0" y1="0" x2="0" y2="156" stroke="#0a0b0d" strokeWidth="1" />
    </svg>
  )
}
