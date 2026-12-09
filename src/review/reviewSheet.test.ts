import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lesionFor, strokeData, timeIds } from '../data/strokes'
import { pathwayData } from '../data/tracts'
import { arteryById } from '../data/vessels'
import { SUPPLY_FACTS } from '../quiz/questions'
import { structureById } from '../data/atlas'
import { computeDeficits, T } from '../stroke/deficits'

/**
 * docs/REVIEW_SHEET.md: everything a clinician needs to check, one page per syndrome,
 * with what the app actually shows (signs computed from the lesion at 24 h). Generated:
 *   npm run review-sheet
 * The test fails when the sheet is out of date, so the reviewer never marks up stale text.
 */
const PATH = new URL('../../docs/REVIEW_SHEET.md', import.meta.url).pathname
const box = '- [ ] correct  - [ ] needs change: ______________________________'

function sheet(): string {
  const out: string[] = []
  out.push('# Deep Brain Atlas: review sheet', '')
  out.push(
    'For a neurologist, neuroradiologist or neuroanatomy teacher. Each entry shows what the app tells a student.',
    'Tick or annotate; corrections go back into `data/*.json` and the entry is marked verified. Generated from the',
    'data by `npm run review-sheet`; do not edit by hand.',
    '',
    'Signs are computed at 24 hours for a medium-sized lesion on the left (or both sides), patient right-handed.',
    `Thresholds: weakness of a body part when ${T.motor * 100}% of its corticospinal streamlines are cut (plain weakness from ${T.severe * 100}%), numbness ${T.sensory * 100}%, ataxia ${T.loop * 100}% of the cerebro-cerebellar loop, hemianopia ${T.optic * 100}% of the optic radiation; cortex ${T.cortex * 100}% of its territory.`,
    '',
  )
  out.push('## Syndromes', '')
  for (const st of strokeData.strokes) {
    const side = st.sides.includes('L') ? 'L' : st.sides[0]
    const les = lesionFor(st.id, side, 'M')!
    const vol = Object.entries(les.volumeMl).filter(([k]) => k !== 'ivh').reduce((a, [, v]) => a + v, 0)
    const d = computeDeficits({
      coverage: les.coverage,
      hemis: side === 'both' ? ['L', 'R'] : [side],
      type: st.type,
      volumeMl: vol,
      hasIvh: (les.volumeMl.ivh ?? 0) > 0.5,
      extraSigns: st.extraSigns,
      time: '24h',
      timeOrder: timeIds,
    })
    out.push(`### ${st.name}`, '')
    out.push(`${st.type === 'haemorrhage' ? 'Haemorrhage' : 'Infarct'}, ${side === 'both' ? 'both sides' : 'left'}, ${vol.toFixed(vol < 2 ? 2 : 1)} mL. Culprit: ${arteryById.get(st.culprit)?.name ?? st.culprit}.`, '')
    out.push(`**Summary.** ${st.summary}`, '', `**Teaching point.** ${st.teaching}`, '')
    out.push('**Signs the app shows:**', '')
    if (d.silent) out.push('- (none)')
    for (const s of d.signs) out.push(`- ${s.text}${s.bodySide && s.bodySide !== 'both' ? ` (${s.bodySide === 'L' ? 'left' : 'right'} side)` : ''}${s.fromDefinition ? ' *(from the syndrome definition)*' : ''}. _${s.because}_`)
    out.push('', box, '')
  }
  out.push('## Fibre pathways', '')
  for (const p of pathwayData.pathways) {
    out.push(`### ${p.name} (${p.abbr})`, '', p.summary, '')
    if (p.somatotopy) out.push(`**Somatotopy.** ${p.somatotopy}`, '')
    out.push(`**When damaged.** ${p.whenDamaged}`, '', box, '')
  }
  out.push('## Blood supply facts used by the quiz', '')
  for (const f of SUPPLY_FACTS) out.push(`- ${structureById.get(f.structure)!.name} ← ${arteryById.get(f.artery)!.name}  [ ] correct`)
  out.push('')
  return out.join('\n')
}

describe('review sheet', () => {
  it('is up to date with the data', () => {
    const text = sheet()
    if (process.env.WRITE_REVIEW_SHEET) writeFileSync(PATH, text)
    expect(readFileSync(PATH, 'utf8')).toBe(text)
  })
})
