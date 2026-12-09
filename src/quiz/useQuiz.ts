import { create } from 'zustand'
import { useBrainStore } from '../state/useBrainStore'
import { makeQuestion, rng, type Question, type QuizKind } from './questions'

interface QuizState {
  active: boolean
  kinds: QuizKind[]
  q: Question | null
  /** The answer given: a choice id, or "structure|side" for a find question. */
  given: string | null
  right: number
  total: number
  start: () => void
  stop: () => void
  setKinds: (k: QuizKind[]) => void
  next: () => void
  answer: (id: string) => void
}

const random = rng(Date.now() % 2 ** 31)

export const findKey = (id: string, side: string | null) => `${id}|${side ?? ''}`

export function isCorrect(q: Question, given: string): boolean {
  return q.kind === 'find' ? given === findKey(q.target.id, q.target.side) : given === q.answer
}

/** Put the question on screen: the right layer, slice and stroke, with nothing that gives it away. */
function stage(q: Question) {
  const b = useBrainStore.getState()
  b.setLayer(q.kind === 'scan' || q.kind === 'patient' ? 'stroke' : 'anatomy')
  b.select(null)
  b.hover(null)
  if (q.kind === 'scan' && q.stroke) {
    b.setStrokeTime(3)
    b.setImaging('dwi')
    if (b.fibres) b.toggleFibres()
    // StrokeFollower turns the axial slice on at the lesion and picks CT or DWI.
    b.setStroke({ kind: 'syndrome', id: q.stroke.id, side: q.stroke.side, size: 'M' })
  } else if (q.kind === 'find') {
    if (b.labels) b.toggleLabels()
    b.setSlice('axial')
    b.setSlicePos('axial', q.z)
    b.requestView('bottom')
  } else {
    b.setSlice('off')
    b.requestView('home')
    // Supply questions: light the structure (its name is in the question; its card stays hidden).
    if (q.kind === 'artery' && q.structure) b.select(q.structure)
  }
}

export const useQuiz = create<QuizState>((set, get) => ({
  active: false,
  kinds: ['scan', 'patient', 'find', 'artery'],
  q: null,
  given: null,
  right: 0,
  total: 0,
  start: () => {
    set({ active: true, right: 0, total: 0 })
    get().next()
  },
  stop: () => {
    set({ active: false, q: null, given: null })
    const b = useBrainStore.getState()
    if (!b.labels) b.toggleLabels()
    b.setLayer('anatomy')
    b.setSlice('off')
    b.requestView('home')
  },
  setKinds: (kinds) => {
    if (!kinds.length) return
    set({ kinds })
    if (get().active) get().next()
  },
  next: () => {
    const q = makeQuestion(get().kinds, random, get().q?.key)
    set({ q, given: null })
    stage(q)
  },
  answer: (id) => {
    const { q, given } = get()
    if (!q || given) return
    const ok = isCorrect(q, id)
    set((s) => ({ given: id, right: s.right + (ok ? 1 : 0), total: s.total + 1 }))
    // Reveal: the target structure lit and labelled, the atlas colours back on the slice.
    const b = useBrainStore.getState()
    if (q.kind === 'find') {
      if (!b.labels) b.toggleLabels()
      b.select(q.target)
    }
  },
}))
