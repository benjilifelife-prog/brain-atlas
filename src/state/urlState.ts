import { structureById } from '../data/atlas'
import { strokeById, strokeData } from '../data/strokes'
import { pathwayById } from '../data/tracts'
import { arteryById } from '../data/vessels'
import { useQuiz } from '../quiz/useQuiz'
import { useBrainStore, type Layer, type Selection, type SliceMode, type StrokeChoice } from './useBrainStore'

/**
 * Shareable links: the view is kept in the URL hash, e.g.
 *   #l=stroke&s=pure-motor.L.M&t=3&i=dwi&sl=axial.6
 * Only what changes the picture is stored (not the camera). Unknown values are ignored.
 * Nothing is written while a quiz is running, so a link never gives an answer away.
 */

const LAYERS: Layer[] = ['anatomy', 'vessels', 'tracts', 'stroke']
const SLICES: SliceMode[] = ['off', 'axial', 'coronal', 'sagittal']

const side = (s: string | undefined): 'L' | 'R' | null => (s === 'L' || s === 'R' ? s : null)

function parseSel(v: string | null, exists: (id: string) => boolean): Selection | null {
  if (!v) return null
  const [id, sd] = v.split('.')
  return exists(id) ? { id, side: side(sd) } : null
}

const fmtSel = (s: Selection | null) => (s ? `${s.id}${s.side ? `.${s.side}` : ''}` : null)

export function readUrlState(hash = window.location.hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''))
  const patch: Partial<ReturnType<typeof useBrainStore.getState>> = {}
  const l = q.get('l') as Layer | null
  if (l && LAYERS.includes(l)) patch.layer = l

  const s = q.get('s')
  if (s) {
    const [a, b, c] = s.split('.')
    let choice: StrokeChoice | null = null
    if (a === 'custom' && arteryById.has(b) && side(c)) choice = { kind: 'custom', artery: b, side: side(c)! }
    else if (strokeById.get(a)?.sides.includes(b as 'L' | 'R' | 'both'))
      choice = { kind: 'syndrome', id: a, side: b as 'L' | 'R' | 'both', size: c === 'S' || c === 'L' ? c : 'M' }
    if (choice) patch.stroke = choice
  }
  const t = Number(q.get('t'))
  if (q.has('t') && Number.isInteger(t) && t >= 0 && t < strokeData.times.length) patch.strokeTime = t
  const i = q.get('i')
  if (i === 't1' || i === 'dwi' || i === 'ct') patch.imaging = i

  const sl = q.get('sl')
  if (sl) {
    const [mode, pos] = sl.split('.')
    if (SLICES.includes(mode as SliceMode)) {
      patch.slice = mode as SliceMode
      const n = Number(pos)
      if (mode !== 'off' && Number.isFinite(n)) patch.slicePos = { ...useBrainStore.getState().slicePos, [mode]: Math.max(-80, Math.min(80, Math.round(n))) }
    }
  }
  const sel = parseSel(q.get('sel'), (id) => structureById.has(id))
  if (sel) patch.selected = sel
  const art = parseSel(q.get('a'), (id) => arteryById.has(id))
  if (art) patch.artery = art
  const pw = parseSel(q.get('p'), (id) => pathwayById.has(id))
  if (pw) patch.pathway = pw
  const c = q.get('c')
  if (c === 'somatotopy' || c === 'pathway' || c === 'direction') patch.tractColour = c
  const cx = q.get('cx')
  if (cx === 'glass' || cx === 'solid' || cx === 'hidden') patch.cortex = cx
  if (q.get('lab') === '0') patch.labels = false
  if (q.get('f') === '0') patch.fibres = false
  return patch
}

export function writeUrlState(): string {
  const s = useBrainStore.getState()
  const q = new URLSearchParams()
  if (s.layer !== 'anatomy') q.set('l', s.layer)
  if (s.layer === 'stroke' && s.stroke) {
    q.set('s', s.stroke.kind === 'custom' ? `custom.${s.stroke.artery}.${s.stroke.side}` : `${s.stroke.id}.${s.stroke.side}.${s.stroke.size}`)
    q.set('t', String(s.strokeTime))
    q.set('i', s.imaging)
    if (!s.fibres) q.set('f', '0')
  }
  if (s.slice !== 'off') q.set('sl', `${s.slice}.${s.slicePos[s.slice]}`)
  const sel = fmtSel(s.selected)
  if (sel) q.set('sel', sel)
  const art = s.layer === 'vessels' ? fmtSel(s.artery) : null
  if (art) q.set('a', art)
  if (s.layer === 'tracts') {
    const pw = fmtSel(s.pathway)
    if (pw) q.set('p', pw)
    if (s.tractColour !== 'somatotopy') q.set('c', s.tractColour)
  }
  if (s.cortex !== 'glass') q.set('cx', s.cortex)
  if (!s.labels) q.set('lab', '0')
  return q.toString()
}

/** The stroke an opening link showed with its own slice: the stroke follower leaves that view alone. */
export const opening: { stroke: StrokeChoice | null } = { stroke: null }

/** Apply the link once at startup, then keep the hash in step with the view. */
export function syncUrlState() {
  const apply = () => {
    const patch = readUrlState()
    opening.stroke = patch.slice !== undefined && patch.stroke ? patch.stroke : null
    // Look at a linked slice the way the slice buttons do (before the patch: this clears the selection).
    const view = { axial: 'bottom', coronal: 'front', sagittal: 'left' } as const
    if (patch.slice && patch.slice !== 'off') useBrainStore.getState().requestView(view[patch.slice])
    useBrainStore.setState(patch)
  }
  apply()
  let timer = 0
  const write = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (useQuiz.getState().active) return
      const h = writeUrlState()
      const url = `${window.location.pathname}${window.location.search}${h ? `#${h}` : ''}`
      if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(null, '', url)
    }, 250)
  }
  useBrainStore.subscribe(write)
  useQuiz.subscribe(write)
  // A link pasted into an open tab only changes the hash.
  window.addEventListener('hashchange', () => {
    if (window.location.hash.replace(/^#/, '') !== writeUrlState()) apply()
  })
}
