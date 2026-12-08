import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, MeshPhysicalMaterial, type BufferGeometry, type Plane, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mniToScene, sceneToMni } from '../data/atlas'
import { arteryById, parseArteryName, vessels } from '../data/vessels'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'
import { blockedArteries } from '../stroke/current'
import { isClipped, useClipPlanes } from './clipping'
import { variableTube } from './tube'

/** Perforators are 0.1–0.5 mm across; drawn at no less than this radius so they can be seen and clicked. */
const MIN_RADIUS = 0.35

const ARTERIAL = '#d62f3c'
const SCHEMATIC = '#ff6f7d'

export interface VesselGroup {
  name: string
  sel: Selection
  kind: 'atlas' | 'schematic'
  geometry: BufferGeometry
}

/** One merged tube mesh per artery and side. */
export function useVesselGroups(): VesselGroup[] {
  return useMemo(() => {
    const byName = new Map<string, BufferGeometry[]>()
    const kinds = new Map<string, 'atlas' | 'schematic'>()
    for (const p of vessels.paths) {
      const pts = p.points.map((q) => new Vector3(...mniToScene(q)))
      const g = variableTube(pts, p.radii.map((r) => Math.max(r, MIN_RADIUS)), p.kind === 'atlas' ? 12 : 7)
      if (!byName.has(p.artery)) byName.set(p.artery, [])
      byName.get(p.artery)!.push(g)
      kinds.set(p.artery, p.kind)
    }
    return [...byName.entries()].map(([name, gs]) => {
      const { id, side } = parseArteryName(name)
      return { name, sel: { id, side }, kind: kinds.get(name)!, geometry: mergeGeometries(gs)! }
    })
  }, [])
}

function Vessel({ group, clip, blocked }: { group: VesselGroup; clip: Plane[]; blocked: boolean }) {
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: group.kind === 'atlas' ? ARTERIAL : SCHEMATIC,
        roughness: 0.32,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
        sheen: 0.4,
        sheenColor: new Color('#ff9aa5'),
      }),
    [group.kind],
  )
  const isSelected = useBrainStore((s) => sameSelection(s.artery, group.sel))
  const isHovered = useBrainStore((s) => sameSelection(s.arteryHover, group.sel))
  const anySelected = useBrainStore((s) => s.artery !== null)

  useEffect(() => {
    material.clippingPlanes = clip
    material.needsUpdate = true
  }, [material, clip])

  const strokeLayer = useBrainStore((s) => s.layer === 'stroke')
  useEffect(() => {
    if (strokeLayer) {
      // No flow beyond a clot: the vessel drains of colour.
      material.color.set(blocked ? '#3b3440' : group.kind === 'atlas' ? ARTERIAL : SCHEMATIC)
      material.emissive.set(blocked ? '#000000' : '#ff3040')
      material.emissiveIntensity = blocked ? 0 : isHovered ? 0.6 : 0.08
      material.transparent = !blocked && !isHovered
      material.opacity = blocked || isHovered ? 1 : 0.45
      material.depthWrite = !material.transparent
      material.needsUpdate = true
      return
    }
    material.color.set(group.kind === 'atlas' ? ARTERIAL : SCHEMATIC)
    const dim = anySelected && !isSelected
    material.emissive.set(isSelected ? '#ff5a68' : '#ff3040')
    material.emissiveIntensity = isSelected ? 0.9 : isHovered ? 0.6 : 0.12
    material.transparent = dim
    material.opacity = dim ? 0.22 : 1
    material.depthWrite = !dim
    material.needsUpdate = true
  }, [material, isSelected, isHovered, anySelected, strokeLayer, blocked, group.kind])

  return (
    <mesh
      name={`vessel-${group.name}`}
      geometry={group.geometry}
      material={material}
      castShadow
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (isClipped(e.point)) return
        e.stopPropagation()
        const st = useBrainStore.getState()
        if (!sameSelection(st.arteryHover, group.sel)) st.hoverArtery(group.sel)
        st.setCursor(sceneToMni(e.point.x, e.point.y, e.point.z))
      }}
      onPointerOut={() => {
        const st = useBrainStore.getState()
        if (sameSelection(st.arteryHover, group.sel)) st.hoverArtery(null)
        st.setCursor(null)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (isClipped(e.point)) return
        e.stopPropagation()
        const st = useBrainStore.getState()
        if (st.layer === 'stroke') {
          // Stroke layer: clicking an artery blocks it. The basilar feeds both sides, so it
          // gives the top-of-the-basilar syndrome; the ACA side is taken from where it was clicked.
          if (group.sel.id === 'basilar') st.setStroke({ kind: 'syndrome', id: 'top-of-basilar', side: 'both', size: 'M' })
          else st.setStroke({ kind: 'custom', artery: group.sel.id, side: group.sel.side ?? (e.point.x < 0 ? 'L' : 'R') })
          return
        }
        st.selectArtery(isSelected ? null : group.sel)
      }}
    />
  )
}

export function Vessels() {
  const layer = useBrainStore((s) => s.layer)
  const stroke = useBrainStore((s) => s.stroke)
  const groups = useVesselGroups()
  const clip = useClipPlanes()
  const blocked = useMemo(() => blockedArteries(layer === 'stroke' ? stroke : null), [layer, stroke])
  if (layer !== 'vessels' && layer !== 'stroke') return null
  return (
    <group>
      {groups
        .filter((g) => arteryById.has(g.sel.id))
        .map((g) => (
          <Vessel key={g.name} group={g} clip={clip} blocked={blocked.groups.has(g.name)} />
        ))}
    </group>
  )
}
