import { describe, expect, it } from 'vitest'
import { atlas, meshMeta, parseMeshName, structureById } from './atlas'

describe('atlas data', () => {
  it('has an entry for every mesh in brain.glb and a mesh for every entry', () => {
    const meshIds = new Set(Object.keys(meshMeta.structures).map((n) => parseMeshName(n).id))
    for (const id of meshIds) expect(structureById.has(id), `no data entry for mesh ${id}`).toBe(true)
    for (const s of atlas.structures) expect(meshIds.has(s.id), `no mesh for entry ${s.id}`).toBe(true)
  })

  it('puts every structure in a known group', () => {
    const groups = new Set(atlas.groups.map((g) => g.id))
    for (const s of atlas.structures) expect(groups.has(s.group), s.id).toBe(true)
  })

  it('ships every entry unverified until the author checks it by hand', () => {
    for (const s of atlas.structures) expect(s.verified, s.id).toBe(false)
  })

  it('names a source for every mesh', () => {
    for (const [name, m] of Object.entries(meshMeta.structures)) expect(meshMeta.sources[m.source], name).toBeTruthy()
  })

  it('has unique ids', () => {
    expect(new Set(atlas.structures.map((s) => s.id)).size).toBe(atlas.structures.length)
  })

  it('confirms the two independent atlases line up in the same space', () => {
    for (const [k, v] of Object.entries(meshMeta.alignmentCheck)) {
      expect(v.centroid_offset_mm, k).toBeLessThan(3)
    }
  })
})
