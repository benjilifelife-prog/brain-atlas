import { describe, expect, it } from 'vitest'
import { useBrainStore } from './useBrainStore'
import { readUrlState, writeUrlState } from './urlState'

describe('shareable links', () => {
  it('round-trips a stroke view', () => {
    useBrainStore.setState(readUrlState('#l=stroke&s=pure-motor.L.M&t=4&i=ct&sl=axial.8&lab=0'))
    const s = useBrainStore.getState()
    expect(s.layer).toBe('stroke')
    expect(s.stroke).toEqual({ kind: 'syndrome', id: 'pure-motor', side: 'L', size: 'M' })
    expect(s.slicePos.axial).toBe(8)
    expect(writeUrlState()).toBe('l=stroke&s=pure-motor.L.M&t=4&i=ct&sl=axial.8&lab=0')
  })
  it('ignores what it does not know', () => {
    const p = readUrlState('#l=nope&s=made-up.L&sel=nothing.L&t=99&sl=oblique.3')
    expect(p).toEqual({})
  })
  it('keeps tract and artery selections', () => {
    expect(readUrlState('#l=tracts&p=motor.R&c=direction')).toMatchObject({ layer: 'tracts', pathway: { id: 'motor', side: 'R' }, tractColour: 'direction' })
    expect(readUrlState('#l=vessels&a=lls.L')).toMatchObject({ artery: { id: 'lls', side: 'L' } })
  })
})
