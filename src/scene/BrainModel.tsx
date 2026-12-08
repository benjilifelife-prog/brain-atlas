import { useGLTF } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, type BufferGeometry, type Material, type Mesh, MeshPhysicalMaterial, type Plane } from 'three'
import { parseMeshName, sceneToMni, structureById, type Side } from '../data/atlas'
import { arteryById, suppliedStructures } from '../data/vessels'
import { coverageOf } from '../stroke/current'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'
import { isClipped, useClipPlanes } from './clipping'

export const BRAIN_URL = `${import.meta.env.BASE_URL}meshes/brain.glb`

interface Part {
  name: string
  id: string
  side: Side | null
  geometry: BufferGeometry
}

/**
 * Translucent "glass" cortex: nearly clear where the surface faces the camera and
 * brighter at grazing angles, so the gyri read as outlines around the deep nuclei,
 * like a fresnel rim in an X-ray.
 */
function makeGlassCortex(): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({
    color: '#c9ced6',
    roughness: 0.55,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    clearcoat: 0.4,
  })
  m.userData.strength = { value: 1 }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uStrength = m.userData.strength
    shader.fragmentShader = 'uniform float uStrength;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
        float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
        float rim = pow(1.0 - facing, 2.2);
        outgoingLight += vec3(0.85, 0.9, 1.0) * rim * 0.35;
        diffuseColor.a = (0.03 + rim * 0.42) * uStrength;
        #include <opaque_fragment>`,
    )
  }
  m.customProgramCacheKey = () => 'glass-cortex'
  return m
}

function makeTissue(hex: string, kind: 'nucleus' | 'tract' | 'fluid' | 'cortex'): MeshPhysicalMaterial {
  const color = new Color(hex)
  const common = { color, metalness: 0, clipShadows: true }
  switch (kind) {
    case 'fluid':
      return new MeshPhysicalMaterial({
        ...common,
        roughness: 0.08,
        clearcoat: 1,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        emissive: color,
        emissiveIntensity: 0.12,
      })
    case 'tract':
      // White matter: a silky, fibrous sheen rather than the wet gloss of grey matter.
      return new MeshPhysicalMaterial({
        ...common,
        roughness: 0.42,
        sheen: 1,
        sheenRoughness: 0.35,
        sheenColor: new Color('#fff6e0'),
        clearcoat: 0.25,
      })
    case 'cortex':
      return new MeshPhysicalMaterial({ ...common, roughness: 0.62, sheen: 0.6, sheenColor: new Color('#e6e2de'), clearcoat: 0.15 })
    default:
      return new MeshPhysicalMaterial({
        ...common,
        roughness: 0.34,
        clearcoat: 0.7,
        clearcoatRoughness: 0.25,
        sheen: 0.5,
        sheenColor: color.clone().lerp(new Color('#ffffff'), 0.5),
      })
  }
}

function kindOf(id: string): 'nucleus' | 'tract' | 'fluid' | 'cortex' {
  const group = structureById.get(id)?.group
  if (group === 'capsule') return 'tract'
  if (group === 'csf') return 'fluid'
  if (group === 'cortex') return 'cortex'
  return 'nucleus'
}

/**
 * How a nucleus shows in the blood-supply layer. "lit" when the selected artery feeds at
 * least half of it (by the territory atlas) or names it as a target; otherwise a ghost.
 */
function supplyState(artery: Selection | null, meshName: string, id: string): 'lit' | 'ghost' | 'ghost-strong' {
  if (!artery) return 'ghost-strong'
  const a = arteryById.get(artery.id)
  if (a?.targets) {
    const sides = artery.side ? [artery.side] : ['L', 'R']
    return a.targets.some((t) => t === id && sides.some((sd) => meshName.endsWith(`-${sd}`))) ? 'lit' : 'ghost'
  }
  return suppliedStructures(artery.id, artery.side).some((x) => x.mesh === meshName && x.fraction >= 0.5) ? 'lit' : 'ghost'
}

function DeepPart({ part, clip }: { part: Part; clip: Plane[] }) {
  const s = structureById.get(part.id)!
  const kind = kindOf(part.id)
  const material = useMemo(() => makeTissue(s.color, kind), [s.color, kind])
  const self: Selection = { id: part.id, side: part.side }
  const isSelected = useBrainStore((st) => sameSelection(st.selected, self))
  const isHovered = useBrainStore((st) => sameSelection(st.hovered, self))
  const somethingSelected = useBrainStore((st) => st.selected !== null && st.selected.id !== 'cortex')
  // Blood-supply layer: the nuclei recede so the arteries read, and the ones the selected
  // artery feeds come forward.
  const supply = useBrainStore((st) =>
    st.layer === 'vessels'
      ? supplyState(st.artery, part.name, part.id)
      : st.layer === 'stroke'
        ? // Stroke layer: the structures the lesion destroys come forward.
          (coverageOf(st.stroke)?.[part.name] ?? 0) >= 0.05
          ? 'lit'
          : st.stroke
            ? 'ghost'
            : 'ghost-strong'
        : st.layer === 'tracts'
          ? 'ghost-strong'
          : null,
  )
  const hover = useBrainStore((st) => st.hover)
  const select = useBrainStore((st) => st.select)
  const setCursor = useBrainStore((st) => st.setCursor)

  useEffect(() => {
    material.clippingPlanes = clip
    material.needsUpdate = true
  }, [material, clip])

  // Focus: the selection glows; everything else fades back so it stands out.
  useEffect(() => {
    const baseOpacity = kind === 'fluid' ? 0.24 : 1
    if (supply) {
      const lit = supply === 'lit'
      material.emissive.set(s.color)
      material.emissiveIntensity = lit ? 0.35 : 0.02
      material.opacity = lit ? 0.92 : kind === 'fluid' ? 0.05 : supply === 'ghost-strong' ? 0.16 : 0.07
      material.transparent = true
      material.depthWrite = lit
      material.needsUpdate = true
      return
    }
    const dim = somethingSelected && !isSelected
    material.emissive.set(s.color)
    material.emissiveIntensity = isSelected ? 0.45 : isHovered ? 0.3 : kind === 'fluid' ? 0.12 : 0.04
    material.opacity = dim ? Math.min(baseOpacity, 0.08) : baseOpacity
    material.transparent = dim || kind === 'fluid'
    material.depthWrite = !material.transparent
    material.needsUpdate = true
  }, [material, isSelected, isHovered, somethingSelected, kind, s.color, supply])

  return (
    <mesh
      name={part.name}
      geometry={part.geometry}
      material={material}
      castShadow
      receiveShadow
      renderOrder={kind === 'fluid' ? 1 : 0}
      // Hits in the cut-away half are invisible: let them fall through to what is behind.
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (isClipped(e.point) || supply) return
        e.stopPropagation()
        if (!sameSelection(useBrainStore.getState().hovered, self)) hover(self)
        setCursor(sceneToMni(e.point.x, e.point.y, e.point.z))
      }}
      onPointerOut={() => {
        if (sameSelection(useBrainStore.getState().hovered, self)) hover(null)
        setCursor(null)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (isClipped(e.point) || supply) return
        e.stopPropagation()
        select(isSelected ? null : self)
      }}
    />
  )
}

function CortexHalf({ part, clip }: { part: Part; clip: Plane[] }) {
  const mode = useBrainStore((s) => s.cortex)
  const hidden = useBrainStore((s) => (part.side ? s.cortexHidden[part.side] : false))
  const selected = useBrainStore((s) => s.selected?.id === 'cortex')
  const focusing = useBrainStore(
    (s) => (s.selected !== null && s.selected.id !== 'cortex') || s.artery !== null || (s.layer === 'stroke' && s.stroke !== null) || s.layer === 'tracts',
  )
  const glass = useMemo(makeGlassCortex, [])
  // Close up, the cortex would fill the screen: thin it to a faint outline while a deep structure is in focus.
  useFrame((_, dt) => {
    const u = glass.userData.strength as { value: number }
    u.value += ((focusing ? 0.22 : 1) - u.value) * Math.min(1, dt * 5)
  })
  const solid = useMemo(() => makeTissue(structureById.get('cortex')!.color, 'cortex'), [])
  const material: Material = mode === 'solid' || selected ? solid : glass
  useEffect(() => {
    for (const m of [glass, solid]) {
      m.clippingPlanes = clip
      m.needsUpdate = true
    }
  }, [glass, solid, clip])
  if (mode === 'hidden' || hidden) return null
  return (
    <mesh
      name={part.name}
      geometry={part.geometry}
      material={material}
      renderOrder={2}
      castShadow={material === solid}
      receiveShadow
      // The glass cortex never catches clicks: they go through to the nuclei inside.
      raycast={material === solid ? undefined : () => null}
    />
  )
}

export function BrainModel() {
  const gltf = useGLTF(BRAIN_URL)
  const clip = useClipPlanes()
  const parts = useMemo(() => {
    const out: Part[] = []
    gltf.scene.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const { id, side } = parseMeshName(mesh.name)
      if (!structureById.has(id)) return
      if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
      out.push({ name: mesh.name, id, side, geometry: mesh.geometry })
    })
    return out
  }, [gltf])

  return (
    <group>
      {parts
        .filter((p) => p.id !== 'cortex')
        .map((p) => (
          <DeepPart key={p.name} part={p} clip={clip} />
        ))}
      {parts
        .filter((p) => p.id === 'cortex')
        .map((p) => (
          <CortexHalf key={p.name} part={p} clip={clip} />
        ))}
    </group>
  )
}

useGLTF.preload(BRAIN_URL)
