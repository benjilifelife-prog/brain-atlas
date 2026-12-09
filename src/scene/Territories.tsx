import { bake } from './gltfGeometry'
import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { DoubleSide, type Mesh, MeshStandardMaterial } from 'three'
import { familyById, territoryKeys } from '../data/vessels'
import { useBrainStore } from '../state/useBrainStore'
import { useClipPlanes } from './clipping'

export const TERRITORIES_URL = `${import.meta.env.BASE_URL}meshes/territories.glb`

/** The selected artery's territory, from the stroke-lesion atlas, as a tinted translucent volume. */
export function Territories() {
  const artery = useBrainStore((s) => s.artery)
  const layer = useBrainStore((s) => s.layer)
  const gltf = useGLTF(TERRITORIES_URL)
  const clip = useClipPlanes()
  const meshes = useMemo(() => {
    const out = new Map<string, Mesh>()
    gltf.scene.traverse((o) => {
      const m = o as Mesh
      if (m.isMesh) out.set(m.name.replace(/^territory-/, ''), bake(m))
    })
    return out
  }, [gltf])
  const materials = useMemo(() => {
    const out = new Map<string, MeshStandardMaterial>()
    for (const [key] of meshes) {
      const fam = familyById.get(key.replace(/-[LR]$/, ''))
      out.set(
        key,
        new MeshStandardMaterial({
          color: fam?.color ?? '#ffffff',
          emissive: fam?.color ?? '#ffffff',
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: DoubleSide,
          roughness: 0.8,
        }),
      )
    }
    return out
  }, [meshes])
  useEffect(() => {
    for (const m of materials.values()) {
      m.clippingPlanes = clip
      m.needsUpdate = true
    }
  }, [materials, clip])

  if (layer !== 'vessels' || !artery) return null
  const keys = territoryKeys(artery.id, artery.side)
  return (
    <group>
      {keys.map((k) => {
        const m = meshes.get(k)
        if (!m) return null
        return <mesh key={k} geometry={m.geometry} material={materials.get(k)} renderOrder={4} raycast={() => null} />
      })}
    </group>
  )
}

useGLTF.preload(TERRITORIES_URL)
