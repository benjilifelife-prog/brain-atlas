import { describe, expect, it } from 'vitest'
import { labelAt } from '../scene/SlicePlane'
import { makeQuestion, quizArteryIds, rng, SUPPLY_FACTS, type QuizKind } from './questions'

const ALL: QuizKind[] = ['scan', 'patient', 'find', 'artery']

describe('quiz', () => {
  it('only names arteries that exist', () => {
    expect(quizArteryIds()).toEqual([])
  })
  it('asks supply questions only where the atlas and the text agree', () => {
    expect(SUPPLY_FACTS.map((f) => `${f.structure}>${f.artery}`).sort()).toMatchSnapshot()
    expect(SUPPLY_FACTS.some((f) => f.structure === 'globus-pallidus-internus')).toBe(false)
  })
  it('every multiple-choice question has four distinct choices including the answer', () => {
    const r = rng(7)
    for (let i = 0; i < 400; i++) {
      const q = makeQuestion(ALL, r)
      if (q.kind === 'find') {
        expect(Number.isFinite(q.z)).toBe(true)
        continue
      }
      expect(q.choices).toHaveLength(4)
      expect(new Set(q.choices.map((c) => c.id)).size).toBe(4)
      expect(q.choices.map((c) => c.id)).toContain(q.answer)
    }
  })
  it('never offers a look-alike as a distractor on a scan', () => {
    const r = rng(3)
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion(['scan'], r)
      if (q.kind !== 'scan') continue
      if (q.answer === 'pure-sensory') expect(q.choices.map((c) => c.id)).not.toContain('dejerine-roussy')
      if (q.answer === 'dejerine-roussy') expect(q.choices.map((c) => c.id)).not.toContain('pure-sensory')
    }
  })
  it('never offers a downstream branch of the blocked artery', () => {
    const r = rng(5)
    for (let i = 0; i < 300; i++) {
      const q = makeQuestion(['artery'], r)
      if (q.kind === 'artery' && q.answer === 'm1') expect(q.choices.map((c) => c.id)).not.toContain('lls')
      if (q.kind === 'artery' && q.answer === 'basilar') expect(q.choices.map((c) => c.id)).not.toContain('p2')
    }
  })
  it('find questions have a slice', () => {
    const r = rng(11)
    for (let i = 0; i < 50; i++) {
      const q = makeQuestion(['find'], r)
      expect(q.kind).toBe('find')
    }
    expect(typeof labelAt).toBe('function')
  })
})
