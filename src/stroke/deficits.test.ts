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
  it('pure motor: face, arm and leg weak on the opposite side, nothing else', () => {
    for (const side of ['L', 'R'] as const) {
      const r = signsFor('pure-motor', side)
      expect(kinds(r.signs)).toEqual(new Set(['motor']))
      expect(ids(r.signs)).toEqual(expect.arrayContaining(['weak', 'face']))
      expect(r.signs.find((s) => s.id.startsWith('weak'))!.parts).toEqual(['arm', 'leg'])
      for (const s of r.signs) expect(s.bodySide).toBe(side === 'L' ? 'R' : 'L')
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
  it('ataxic hemiparesis: mild weakness plus ataxia, both sides, from the fibres cut', () => {
    for (const side of ['L', 'R'] as const) {
      const r = signsFor('ataxic-hemiparesis', side)
      expect(ids(r.signs)).toEqual(expect.arrayContaining(['weak', 'ataxia']))
      expect(r.signs.find((s) => s.id.startsWith('weak'))!.text).toMatch(/^Mild/)
      expect(r.signs.every((s) => !s.fromDefinition)).toBe(true)
    }
  })
  it('dysarthria–clumsy hand: face and tongue, with only a mildly weak, clumsy hand', () => {
    for (const side of ['L', 'R'] as const) {
      const r = signsFor('dysarthria-clumsy-hand', side)
      expect(ids(r.signs)).toEqual(expect.arrayContaining(['face', 'weak']))
      expect(r.signs.find((s) => s.id.startsWith('weak'))!.text).toMatch(/clumsy hand/)
      expect(kinds(r.signs).has('sensory')).toBe(false)
    }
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
    for (const side of ['L', 'R'] as const) {
      const r = signsFor('anterior-choroidal', side)
      expect(ids(r.signs)).toEqual(expect.arrayContaining(['weak', 'numb-radiation', 'hemianopia-or']))
      expect(r.signs.every((s) => !s.fromDefinition)).toBe(true)
    }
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
  it('ACA occlusion: leg more than arm, face spared (medial cortex)', () => {
    for (const side of ['L', 'R'] as const) {
      const les = lesionFor('aca-occlusion', side, 'M')!
      const c = (k: string) => les.coverage[`fib-motor-${k}-${side}`] ?? 0
      expect(c('leg')).toBeGreaterThan(c('arm'))
      expect(c('face')).toBeLessThan(0.15)
      expect(ids(signsFor('aca-occlusion', side).signs)).toContain('weak')
    }
  })
  it('M1 occlusion: the optic radiation is cut, so half the visual field goes', () => {
    expect(ids(signsFor('mca-occlusion', 'L').signs)).toContain('hemianopia-or')
  })
  it('pure sensory: no corticospinal fibres cut', () => {
    for (const side of ['L', 'R'] as const) {
      const les = lesionFor('pure-sensory', side, 'M')!
      expect(Object.keys(les.coverage).some((k) => k.startsWith('fib-motor'))).toBe(false)
    }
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

describe('fibre tracts', () => {
  it('lie in the posterior limb in the textbook order: face, arm, leg in front of the sensory radiation', async () => {
    const { tracts } = await import('../data/tracts')
    expect(tracts.alignmentCheck.corticospinalThroughPosteriorLimb.L).toBeGreaterThan(0.95)
    expect(tracts.alignmentCheck.corticospinalThroughPosteriorLimb.R).toBeGreaterThan(0.95)
  })
})
