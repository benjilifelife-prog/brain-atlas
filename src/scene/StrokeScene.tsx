import { bake } from './gltfGeometry'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, type Mesh, MeshPhysicalMaterial, type Plane, Vector3 } from 'three'
import { mniToScene } from '../data/atlas'
import { territoryKeys, vessels } from '../data/vessels'
import { useBrainStore } from '../state/useBrainStore'
import { blockedArteries, currentStroke } from '../stroke/current'
import { isClipped, useClipPlanes } from './clipping'
import { TERRITORIES_URL } from './Territories'
import { variableTube } from './tube'

export const LESIONS_URL = `${import.meta.env.BASE_URL}meshes/lesions.glb`

/** How solid the infarct looks in 3D over time: tissue at risk at onset, dead by a day, a shrunken scar by months. */
const INFARCT_OPACITY = [0.22, 0.4, 0.55, 0.68, 0.72, 0.62, 0.5]

function useMeshIndex(url: string, prefix: string) {
  const gltf = useGLTF(url)
  return useMemo(() => {
    const out = new Map<string, Mesh>()
    gltf.scene.traverse((o) => {
      const m = o as Mesh
      if (m.isMesh) out.set(m.name.replace(prefix, ''), bake(m))
    })
    return out
  }, [gltf, prefix])
}

function makeMaterials() {
  return {
    infarct: new MeshPhysicalMaterial({
      color: '#8f5bff',
      emissive: new Color('#6a2cff'),
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      roughness: 0.5,
      side: DoubleSide,
    }),
    haemorrhage: new MeshPhysicalMaterial({
      color: '#7a0710',
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      emissive: new Color('#3a0006'),
      emissiveIntensity: 0.4,
    }),
    ivh: new MeshPhysicalMaterial({
      color: '#a3111d',
      transparent: true,
      opacity: 0.75,
      roughness: 0.3,
      clearcoat: 0.8,
      depthWrite: false,
    }),
  }
}

/** The clot (dark, beating gently) or the rupture point (bright red). */
function Marker({ mni, rupture }: { mni: [number, number, number]; rupture: boolean }) {
  const ref = useRef<Mesh>(null)
  // Hidden when it lies in the cut-away half, like everything else there.
  useBrainStore((s) => s.slicePos)
  const hidden = isClipped(new Vector3(...mniToScene(mni)))
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.setScalar(1 + 0.18 * Math.sin(clock.elapsedTime * 4))
  })
  if (hidden) return null
  return (
    <mesh ref={ref} position={mniToScene(mni)} renderOrder={6}>
      <sphereGeometry args={[rupture ? 2.2 : 1.6, 24, 16]} />
      <meshStandardMaterial
        color={rupture ? '#ff2233' : '#120910'}
        emissive={rupture ? '#ff0018' : '#3b0d2a'}
        emissiveIntensity={rupture ? 1.6 : 0.6}
        roughness={0.4}
        depthTest={false}
      />
    </mesh>
  )
}

/** The one perforating branch a lacune comes from, drawn dark beyond the clot. */
function BlockedBranch({ pathIndex, clot, clip }: { pathIndex: number; clot: [number, number, number]; clip: Plane[] }) {
  const geometry = useMemo(() => {
    const p = vessels.paths[pathIndex]
    const pts = p.points.map((q) => new Vector3(...mniToScene(q)))
    const c = new Vector3(...mniToScene(clot))
    let k = 0
    pts.forEach((q, i) => {
      if (q.distanceTo(c) < pts[k].distanceTo(c)) k = i
    })
    const tail = pts.slice(Math.max(0, k - 1))
    const radii = p.radii.slice(Math.max(0, k - 1)).map((r) => Math.max(r, 0.35) + 0.12)
    return tail.length >= 2 ? variableTube(tail, radii, 8) : null
  }, [pathIndex, clot])
  const material = useMemo(() => new MeshPhysicalMaterial({ color: '#2a2230', roughness: 0.6 }), [])
  useEffect(() => {
    material.clippingPlanes = clip
    material.needsUpdate = true
  }, [material, clip])
  if (!geometry) return null
  return <mesh geometry={geometry} material={material} renderOrder={5} />
}

export function StrokeScene() {
  const layer = useBrainStore((s) => s.layer)
  const choice = useBrainStore((s) => s.stroke)
  const time = useBrainStore((s) => s.strokeTime)
  const clip = useClipPlanes()
  const lesionMeshes = useMeshIndex(LESIONS_URL, 'lesion-')
  const territoryMeshes = useMeshIndex(TERRITORIES_URL, 'territory-')
  const materials = useMemo(makeMaterials, [])
  const cur = useMemo(() => currentStroke(choice, time), [choice, time])
  const blocked = useMemo(() => blockedArteries(choice), [choice])

  useEffect(() => {
    for (const m of Object.values(materials)) {
      m.clippingPlanes = clip
      m.needsUpdate = true
    }
  }, [materials, clip])
  useEffect(() => {
    materials.infarct.opacity = INFARCT_OPACITY[time] ?? 0.6
  }, [materials, time])

  if (layer !== 'stroke' || !cur) return null

  const parts: { key: string; mesh: Mesh; comp: 'infarct' | 'haemorrhage' | 'ivh' }[] = []
  if (cur.lesion) {
    for (const comp of Object.keys(cur.lesion.runs) as ('infarct' | 'haemorrhage' | 'ivh')[]) {
      const m = lesionMeshes.get(`${cur.lesion.key.replaceAll('|', '_')}-${comp}`)
      if (m) parts.push({ key: comp, mesh: m, comp })
    }
  } else if (cur.customKey) {
    const [artery, side] = cur.customKey.split('|') as [string, 'L' | 'R']
    for (const k of territoryKeys(artery, side)) {
      const m = territoryMeshes.get(k)
      if (m) parts.push({ key: k, mesh: m, comp: 'infarct' })
    }
  }

  return (
    <group>
      {parts.map((p) => (
        <mesh key={p.key} geometry={p.mesh.geometry} material={materials[p.comp]} renderOrder={p.comp === 'haemorrhage' ? 0 : 4} raycast={() => null} />
      ))}
      {blocked.branchPath !== null && blocked.clotMni && <BlockedBranch pathIndex={blocked.branchPath} clot={blocked.clotMni} clip={clip} />}
      {blocked.clotMni && <Marker mni={blocked.clotMni} rupture={blocked.rupture} />}
    </group>
  )
}

useGLTF.preload(LESIONS_URL)
