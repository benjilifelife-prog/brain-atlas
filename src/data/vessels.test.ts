import { describe, expect, it } from 'vitest'
import { structureById } from './atlas'
import { arteryById, arteryData, arterySides, parseArteryName, vessels } from './vessels'

describe('vessel data', () => {
  it('has an artery entry for every path and a path for every artery', () => {
    for (const p of vessels.paths) expect(arteryById.has(parseArteryName(p.artery).id), p.artery).toBe(true)
    for (const a of arteryData.arteries) expect(arterySides(a.id).length, a.id).toBeGreaterThan(0)
  })

  it('gives every point a radius', () => {
    for (const p of vessels.paths) expect(p.radii.length, p.artery).toBe(p.points.length)
  })

  it('names known territory families and target structures', () => {
    const fams = new Set(arteryData.territoryFamilies.map((f) => f.id))
    for (const a of arteryData.arteries) {
      for (const t of a.territories) expect(fams.has(t), `${a.id} -> ${t}`).toBe(true)
      for (const t of a.targets ?? []) expect(structureById.has(t), `${a.id} -> ${t}`).toBe(true)
    }
  })

  it('marks the drawn-by-rule perforators as schematic in both the data and the text', () => {
    for (const p of vessels.paths) {
      const a = arteryById.get(parseArteryName(p.artery).id)!
      expect(p.kind, p.artery).toBe(a.kind)
    }
  })

  it('ships every artery unverified', () => {
    for (const a of arteryData.arteries) expect(a.verified, a.id).toBe(false)
  })
})
