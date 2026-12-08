import type { ThreeEvent } from '@react-three/fiber'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { Color } from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { meshMeta, sceneToMni } from '../data/atlas'
import { keyByCode, parseBundleKey, partById, partOf, pathwayOfBundle, tracts } from '../data/tracts'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'
import { useLesionTexture } from '../stroke/useLesionTexture'
import { BACKGROUND } from './BrainCanvas'
import { isClipped, useClipPlanes } from './clipping'

const URL = `${import.meta.env.BASE_URL}${tracts.display.file}`

interface Streamline {
  key: string
  bundle: string
  side: 'L' | 'R'
  pathway: string
  /** First segment index in the merged geometry, and segment count. */
  seg0: number
  segs: number
  /** Points in scene coordinates, xyz interleaved. */
  pts: Float32Array
}

let cache: Promise<Float32Array> | null = null
function loadStreamlines(): Promise<Float32Array> {
  cache ??= fetch(URL)
    .then((r) => {
      if (!r.ok) throw new Error(`${URL}: ${r.status}`)
      return r.arrayBuffer()
    })
    .then((b) => new Float32Array(b))
  return cache
}

/** Streamlines cut by a lesion label volume (slice grid, x fastest). */
function cutSet(lines: Streamline[], lesion: Uint8Array): Set<number> {
  const { dims, originMni } = meshMeta.volume
  const out = new Set<number>()
  lines.forEach((l, n) => {
    const p = l.pts
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = sceneToMni(p[i], p[i + 1], p[i + 2])
      const a = Math.round(x - originMni[0])
      const b = Math.round(y - originMni[1])
      const c = Math.round(z - originMni[2])
      if (a < 0 || b < 0 || c < 0 || a >= dims[0] || b >= dims[1] || c >= dims[2]) continue
      // only cuts from the capsule up count, as in build_lesions.py (FIBRE_Z_MIN)
      if (z < -2) continue
      if (lesion[a + dims[0] * (b + dims[1] * c)]) {
        out.add(n)
        return
      }
    }
  })
  return out
}

function baseColour(l: Streamline, mode: string, p: Float32Array, i: number, out: Color) {
  if (mode === 'direction') {
    // Diffusion convention: red left-right, green front-back, blue up-down (MNI axes).
    const dx = Math.abs(p[i + 3] - p[i])
    const dz = Math.abs(p[i + 4] - p[i + 1]) // scene y = MNI z
    const dy = Math.abs(p[i + 5] - p[i + 2]) // scene z = -MNI y
    const n = Math.hypot(dx, dy, dz) || 1
    out.setRGB(dx / n, dy / n, dz / n).convertSRGBToLinear()
    return
  }
  const part = partOf(l.bundle)
  const hex = mode === 'somatotopy' && part ? partById.get(part)!.color : pathwayOfBundle.get(l.bundle)!.color
  out.set(hex)
}

/**
 * The fibre pathways from the HCP-1065 population tractography atlas, drawn as lines.
 * Tracts layer: all pathways, coloured by pathway, by body part, or by direction.
 * Stroke layer: the streamlines the lesion cuts stand out; the rest fade.
 */
export function Tracts() {
  const layer = useBrainStore((s) => s.layer)
  const fibres = useBrainStore((s) => s.fibres)
  const stroke = useBrainStore((s) => s.stroke)
  const mode = useBrainStore((s) => s.tractColour)
  const pathway = useBrainStore((s) => s.pathway)
  const hoverSel = useBrainStore((s) => s.pathwayHover)
  const clip = useClipPlanes()
  const size = useThree((s) => s.size)
  const lesionTex = useLesionTexture()
  const on = layer === 'tracts' || (layer === 'stroke' && fibres && stroke !== null)
  const [data, setData] = useState<Float32Array | null>(null)

  useEffect(() => {
    if (!on || data) return
    loadStreamlines()
      .then(setData)
      .catch((err) => console.error('[brain-atlas] streamlines', err))
  }, [on, data])

  const built = useMemo(() => {
    if (!data) return null
    const lines: Streamline[] = []
    let seg = 0
    for (const [code, start, len] of tracts.display.index) {
      const key = keyByCode[code]
      const { bundle, side } = parseBundleKey(key)
      lines.push({
        key,
        bundle,
        side,
        pathway: pathwayOfBundle.get(bundle)?.id ?? '',
        seg0: seg,
        segs: len - 1,
        pts: data.subarray(start * 3, (start + len) * 3),
      })
      seg += len - 1
    }
    const pos = new Float32Array(seg * 6)
    const segLine = new Int32Array(seg)
    lines.forEach((l, n) => {
      for (let s = 0; s < l.segs; s++) {
        pos.set(l.pts.subarray(s * 3, s * 3 + 6), (l.seg0 + s) * 6)
        segLine[l.seg0 + s] = n
      }
    })
    const geometry = new LineSegmentsGeometry()
    geometry.setPositions(pos)
    geometry.setColors(new Float32Array(seg * 6))
    const material = new LineMaterial({ vertexColors: true, linewidth: 1.6, worldUnits: false, transparent: false })
    const object = new LineSegments2(geometry, material)
    object.frustumCulled = false
    return { lines, segLine, geometry, material, object, colours: new Float32Array(seg * 6) }
  }, [data])

  // Lesion -> cut streamlines (stroke layer).
  const cut = useMemo(() => {
    if (!built || layer !== 'stroke' || !lesionTex) return null
    return cutSet(built.lines, lesionTex.image.data as Uint8Array)
  }, [built, layer, lesionTex])

  useEffect(() => {
    if (!built) return
    built.material.clippingPlanes = clip
    built.material.resolution.set(size.width, size.height)
    built.material.needsUpdate = true
  }, [built, clip, size])

  // Colours: base colour, then dim everything outside the focus.
  useEffect(() => {
    if (!built) return
    const { lines, colours, geometry } = built
    const bg = new Color(BACKGROUND).convertSRGBToLinear()
    const c = new Color()
    const focus = (l: Streamline, sel: Selection | null) => !sel || (sel.id === l.pathway && (!sel.side || sel.side === l.side))
    lines.forEach((l, n) => {
      const inFocus = layer === 'stroke' ? (cut?.has(n) ?? false) : focus(l, pathway)
      const hot = layer === 'tracts' && hoverSel !== null && focus(l, hoverSel)
      const k = layer === 'stroke' ? (inFocus ? 1.15 : 0.22) : inFocus ? (hot ? 1.25 : 1) : hot ? 0.6 : 0.25
      for (let s = 0; s < l.segs; s++) {
        const i = s * 3
        baseColour(l, mode, l.pts, i, c)
        // k is perceptual brightness; colours here are linear, hence the power.
        if (k > 1) c.multiplyScalar(k)
        else c.lerp(bg, 1 - Math.pow(k, 2.2))
        const o = (l.seg0 + s) * 6
        colours[o] = colours[o + 3] = c.r
        colours[o + 1] = colours[o + 4] = c.g
        colours[o + 2] = colours[o + 5] = c.b
      }
    })
    geometry.setColors(colours)
  }, [built, mode, pathway, hoverSel, layer, cut])

  useEffect(() => () => {
    built?.geometry.dispose()
    built?.material.dispose()
  }, [built])

  if (!on || !built) return null
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>): Selection | null => {
    const hit = e.intersections.find((h) => h.object === built.object && !isClipped(h.point))
    if (!hit || hit.faceIndex == null) return null
    const l = built.lines[built.segLine[hit.faceIndex]]
    return l ? { id: l.pathway, side: l.side } : null
  }
  return (
    <primitive
      object={built.object}
      renderOrder={2}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (layer !== 'tracts') return
        const sel = pick(e)
        if (!sel) return
        e.stopPropagation()
        const st = useBrainStore.getState()
        if (!sameSelection(st.pathwayHover, sel)) st.hoverPathway(sel)
        st.setCursor(sceneToMni(e.point.x, e.point.y, e.point.z))
      }}
      onPointerOut={() => useBrainStore.getState().hoverPathway(null)}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (layer !== 'tracts') return
        const sel = pick(e)
        if (!sel) return
        e.stopPropagation()
        const st = useBrainStore.getState()
        st.selectPathway(sameSelection(st.pathway, sel) ? null : sel)
      }}
    />
  )
}
