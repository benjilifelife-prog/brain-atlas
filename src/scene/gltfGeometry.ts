import { BufferAttribute, BufferGeometry, type Mesh } from 'three'

/**
 * A mesh's geometry as plain float32 in scene coordinates. The published GLBs are
 * meshopt-compressed with quantized positions (tools/pack_assets.mjs): the vertices are
 * small integers and the node carries the scale and offset back to millimetres. The app
 * draws the geometry without its node, so the node transform is baked in here.
 */
export function worldGeometry(mesh: Mesh): BufferGeometry {
  mesh.updateWorldMatrix(true, false)
  const src = mesh.geometry
  const g = new BufferGeometry()
  for (const [name, attr] of Object.entries(src.attributes)) {
    const n = attr.count
    const s = attr.itemSize
    const out = new Float32Array(n * s)
    const get = [attr.getX, attr.getY, attr.getZ, attr.getW]
    for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) out[i * s + k] = get[k].call(attr, i)
    g.setAttribute(name, new BufferAttribute(out, s))
  }
  if (src.index) g.setIndex(new BufferAttribute(new Uint32Array(src.index.array), 1))
  g.applyMatrix4(mesh.matrixWorld)
  if (g.attributes.normal) {
    // Quantized normals come back slightly short; renormalise.
    g.normalizeNormals()
  } else {
    g.computeVertexNormals()
  }
  g.computeBoundingSphere()
  return g
}

/** Bake a loaded mesh's geometry once (see worldGeometry); safe to call again. */
export function bake(mesh: Mesh): Mesh {
  if (!mesh.userData.baked) {
    mesh.geometry = worldGeometry(mesh)
    mesh.userData.baked = true
  }
  return mesh
}
