import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three'

/**
 * A tube along a polyline whose radius varies point to point (vessels taper), with
 * rotation-minimising frames so the surface does not twist, and closed ends.
 */
export function variableTube(points: Vector3[], radii: number[], radialSegments = 10, samplesPerMm = 0.8): BufferGeometry {
  const curve = new CatmullRomCurve3(points, false, 'centripetal')
  const length = curve.getLength()
  const n = Math.max(4, Math.ceil(length * samplesPerMm))
  const frames = curve.computeFrenetFrames(n, false)
  const radiusAt = (u: number) => {
    const f = u * (radii.length - 1)
    const i = Math.min(Math.floor(f), radii.length - 2)
    return radii[i] + (radii[i + 1] - radii[i]) * (f - i)
  }

  const rings = n + 1
  const ringVerts = radialSegments + 1
  const pos = new Float32Array((rings * ringVerts + 2) * 3)
  const nor = new Float32Array((rings * ringVerts + 2) * 3)
  const tangentLast = new Vector3()
  const p = new Vector3()
  const v = new Vector3()
  for (let i = 0; i < rings; i++) {
    const u = i / n
    curve.getPointAt(u, p)
    const r = radiusAt(u)
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j < ringVerts; j++) {
      const a = (j / radialSegments) * Math.PI * 2
      v.set(0, 0, 0).addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize()
      const k = (i * ringVerts + j) * 3
      pos[k] = p.x + r * v.x
      pos[k + 1] = p.y + r * v.y
      pos[k + 2] = p.z + r * v.z
      nor[k] = v.x
      nor[k + 1] = v.y
      nor[k + 2] = v.z
    }
  }
  // End-cap centres.
  const capStart = rings * ringVerts
  const capEnd = capStart + 1
  curve.getPointAt(0, p)
  pos.set([p.x, p.y, p.z], capStart * 3)
  const t0 = curve.getTangentAt(0)
  nor.set([-t0.x, -t0.y, -t0.z], capStart * 3)
  curve.getPointAt(1, p)
  pos.set([p.x, p.y, p.z], capEnd * 3)
  curve.getTangentAt(1, tangentLast)
  nor.set([tangentLast.x, tangentLast.y, tangentLast.z], capEnd * 3)

  const idx: number[] = []
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringVerts + j
      const b = (i + 1) * ringVerts + j
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  for (let j = 0; j < radialSegments; j++) {
    idx.push(capStart, j + 1, j)
    const last = n * ringVerts
    idx.push(capEnd, last + j, last + j + 1)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setIndex(idx)
  return g
}
