import { describe, expect, it } from 'vitest'
import { lesionFor, strokeById, strokeData, timeIds, type StrokeSide } from '../data/strokes'
import { computeDeficits, type Sign } from './deficits'

function signsFor(id: string, side: StrokeSide, size: 'S' | 'M' | 'L' = 'M', time = '24h') {
  const st = strokeById.get(id)!
  const les = lesionFor(id, side, size)!
  expect(les, `${id} ${side}`).toBeTruthy()
  const vol = Object.entries(les.volumeMl).filter(([k]) => k !== 'ivh').reduce((a, [, v]) => a + v, 0)
  return computeDeficits({
    coverage: les.coverage,
    hemis: side === 'both' ? ['L', 'R'] : [side],
    type: st.type,
    volumeMl: vol,
    hasIvh: (les.volumeMl.ivh ?? 0) > 0.5,
    extraSigns: st.extraSigns,
    time,
    timeOrder: timeIds,
  })
}
const ids = (s: Sign[]) => s.map((x) => x.id.replace(/-[LR]$/, ''))
const kinds = (s: Sign[]) => new Set(s.map((x) => x.kind))

describe('every syndrome produces its textbook picture from the lesion alone', () => {
  it('pure motor: weakness of the opposite side, nothing else', () => {
    for (const side of ['L', 'R'] as const) {
      const r = signsFor('pure-motor', side)
      expect(ids(r.signs)).toEqual(['weak'])
      expect(r.signs[0].bodySide).toBe(side === 'L' ? 'R' : 'L')
      expect(r.noCorticalSigns).toBe(true)
    }
  })
  it('pure sensory: numbness only', () => {
    const r = signsFor('pure-sensory', 'L')
    expect(kinds(r.signs)).toEqual(new Set(['sensory']))
    expect(r.noCorticalSigns).toBe(true)
  })
  it('sensorimotor: weakness and numbness on the same side', () => {
    const r = signsFor('sensorimotor', 'R')
    expect(kinds(r.signs).has('motor') && kinds(r.signs).has('sensory')).toBe(true)
    expect(new Set(r.signs.filter((s) => s.bodySide).map((s) => s.bodySide))).toEqual(new Set(['L']))
  })
  it('ataxic hemiparesis: weakness plus ataxia', () => {
    expect(ids(signsFor('ataxic-hemiparesis', 'L').signs)).toEqual(expect.arrayContaining(['weak', 'ataxia']))
  })
  it('dysarthria–clumsy hand: genu and clumsy hand', () => {
    expect(ids(signsFor('dysarthria-clumsy-hand', 'L').signs)).toEqual(expect.arrayContaining(['genu', 'clumsy-hand']))
  })
  it('Dejerine–Roussy: the pain appears only late', () => {
    expect(ids(signsFor('dejerine-roussy', 'L', 'M', '24h').signs)).not.toContain('central-pain')
    expect(ids(signsFor('dejerine-roussy', 'L', 'M', '3m').signs)).toContain('central-pain')
  })
  it('paramedian thalamic: memory loss; bilateral adds sleepiness and gaze palsy, no weakness', () => {
    const one = ids(signsFor('paramedian-thalamic', 'L').signs)
    expect(one).toContain('memory')
    expect(one).not.toContain('weak')
    const both = ids(signsFor('paramedian-thalamic', 'both').signs)
    expect(both).toEqual(expect.arrayContaining(['hypersomnolence', 'vertical-gaze']))
  })
  it('tuberothalamic: cognitive, not motor or sensory', () => {
    const k = kinds(signsFor('tuberothalamic', 'R').signs)
    expect(k.has('cognitive')).toBe(true)
    expect(k.has('motor') || k.has('sensory')).toBe(false)
  })
  it('anterior choroidal: the triad', () => {
    expect(ids(signsFor('anterior-choroidal', 'L').signs)).toEqual(expect.arrayContaining(['weak', 'numb-capsule', 'hemianopia-ach']))
  })
  it('caudate infarct: abulia', () => {
    expect(ids(signsFor('caudate-infarct', 'L').signs)).toContain('abulia')
  })
  it('hemiballismus: flinging movements without weakness', () => {
    const s = ids(signsFor('hemiballismus', 'R').signs)
    expect(s).toContain('ballism')
    expect(s).not.toContain('weak')
  })
  it('striatocapsular: large deep infarct with weakness', () => {
    expect(ids(signsFor('striatocapsular', 'L').signs)).toContain('weak')
  })
  it('M1 occlusion: aphasia on the left, neglect on the right, with gaze deviation', () => {
    expect(ids(signsFor('mca-occlusion', 'L').signs)).toEqual(expect.arrayContaining(['aphasia', 'gaze', 'weak']))
    expect(ids(signsFor('mca-occlusion', 'R').signs)).toEqual(expect.arrayContaining(['neglect', 'gaze']))
    expect(signsFor('mca-occlusion', 'L').noCorticalSigns).toBe(false)
  })
  it('ACA occlusion: leg more than arm', () => {
    expect(ids(signsFor('aca-occlusion', 'L').signs)).toContain('leg')
  })
  it('PCA occlusion: hemianopia, with thalamic numbness', () => {
    expect(ids(signsFor('pca-occlusion', 'R').signs)).toEqual(expect.arrayContaining(['hemianopia', 'numb-thal']))
  })
  it('top of the basilar: both thalami and both occipital lobes', () => {
    expect(ids(signsFor('top-of-basilar', 'both').signs)).toEqual(expect.arrayContaining(['cortical-blindness', 'hypersomnolence']))
  })
  it('putaminal haemorrhage: weakness; the eyes turn only with a bigger bleed', () => {
    expect(ids(signsFor('putaminal-haemorrhage', 'L', 'S').signs)).not.toContain('gaze-toward')
    expect(ids(signsFor('putaminal-haemorrhage', 'L', 'M').signs)).toEqual(expect.arrayContaining(['weak', 'gaze-toward']))
  })
  it('thalamic haemorrhage: numbness and ventricular blood', () => {
    expect(ids(signsFor('thalamic-haemorrhage', 'L', 'M').signs)).toEqual(expect.arrayContaining(['numb-thal', 'ivh']))
  })
  it('caudate haemorrhage: ventricular blood and meningism', () => {
    expect(ids(signsFor('caudate-haemorrhage', 'R', 'M').signs)).toEqual(expect.arrayContaining(['ivh', 'meningism']))
  })
})

describe('stroke data', () => {
  it('has a lesion for every listed side (and size)', () => {
    for (const s of strokeData.strokes)
      for (const side of s.sides)
        for (const size of s.type === 'haemorrhage' ? (['S', 'M', 'L'] as const) : (['M'] as const))
          expect(lesionFor(s.id, side, size), `${s.id} ${side} ${size}`).toBeTruthy()
  })
  it('ships every syndrome unverified', () => {
    for (const s of strokeData.strokes) expect(s.verified, s.id).toBe(false)
  })
})
