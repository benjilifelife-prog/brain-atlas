import { useEffect, useMemo, useState } from 'react'
import {
  Color,
  Data3DTexture,
  DataTexture,
  DoubleSide,
  GLSL3,
  LinearFilter,
  NearestFilter,
  RedFormat,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector3,
} from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { meshMeta, mniToScene, parseMeshName, sceneToMni, structureById } from '../data/atlas'
import { sameSelection, useBrainStore } from '../state/useBrainStore'

const BASE = import.meta.env.BASE_URL
const { dims, originMni, labels } = meshMeta.volume

/** Label volume kept on the CPU too, so the slice can say what is under the pointer. */
let labelData: Uint8Array | null = null

export function labelAt(mni: readonly number[]): { id: string; side: 'L' | 'R' | null } | null {
  if (!labelData) return null
  const [i, j, k] = mni.map((v, a) => Math.round(v - originMni[a]))
  if (i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]) return null
  const n = labelData[i + dims[0] * (j + dims[1] * k)]
  return n ? parseMeshName(labels[n - 1]) : null
}

async function loadVolume(url: string, filter: typeof LinearFilter | typeof NearestFilter): Promise<Data3DTexture> {
  const buf = await (await fetch(url)).arrayBuffer()
  const data = new Uint8Array(buf)
  if (data.length !== dims[0] * dims[1] * dims[2]) throw new Error(`${url}: ${data.length} bytes, expected ${dims.join('×')}`)
  const tex = new Data3DTexture(data, dims[0], dims[1], dims[2])
  tex.format = RedFormat
  tex.type = UnsignedByteType
  tex.minFilter = filter
  tex.magFilter = filter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}

/** Label value n -> the colour of structure labels[n - 1]; alpha marks the selected one. */
function makePalette(selected: string | null): DataTexture {
  const px = new Uint8Array(256 * 4)
  const c = new Color()
  labels.forEach((name, i) => {
    const { id } = parseMeshName(name)
    c.set(structureById.get(id)?.color ?? '#ffffff')
    const o = (i + 1) * 4
    px[o] = c.r * 255
    px[o + 1] = c.g * 255
    px[o + 2] = c.b * 255
    px[o + 3] = selected === null || selected === id ? 255 : 90
  })
  const tex = new DataTexture(px, 256, 1, RGBAFormat)
  tex.needsUpdate = true
  return tex
}

const vertexShader = /* glsl */ `
  out vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

// Scene -> MNI is (x, y, z) -> (x, -z, y). Voxel i's centre sits at texture coordinate (i + 0.5) / dim.
const fragmentShader = /* glsl */ `
  precision highp sampler3D;
  uniform sampler3D uT1;
  uniform sampler3D uLabels;
  uniform sampler2D uPalette;
  uniform vec3 uOrigin;
  uniform vec3 uDims;
  uniform float uOverlay;
  in vec3 vWorld;
  out vec4 fragColor;
  void main() {
    vec3 mni = vec3(vWorld.x, -vWorld.z, vWorld.y);
    vec3 tc = (mni - uOrigin + 0.5) / uDims;
    if (any(lessThan(tc, vec3(0.0))) || any(greaterThan(tc, vec3(1.0)))) discard;
    float g = texture(uT1, tc).r;
    float label = floor(texture(uLabels, tc).r * 255.0 + 0.5);
    if (g < 0.5 / 255.0 && label < 0.5) discard;
    // The volume holds display (sRGB) values; the renderer expects linear light.
    vec3 col = vec3(pow(g, 2.2)) * 0.92;
    if (label > 0.5) {
      vec4 p = texture(uPalette, vec2((label + 0.5) / 256.0, 0.5));
      // Tint the MRI rather than paint over it, so the real grey-white contrast shows through.
      vec3 tint = pow(p.rgb, vec3(2.2)) * (0.25 + 0.9 * pow(g, 2.2));
      col = mix(col, tint, uOverlay * (0.25 + 0.6 * p.a));
    }
    fragColor = vec4(col, 1.0);
  }
`

/**
 * The cut face of the active slice: the real ICBM 2009c T1 MRI sampled at the plane,
 * with the atlas structures tinted in their colours. The meshes are clipped at the
 * same plane, so the slice sits exactly where the cut is.
 */
export function SlicePlane() {
  const slice = useBrainStore((s) => s.slice)
  const pos = useBrainStore((s) => (s.slice === 'off' ? 0 : s.slicePos[s.slice]))
  const selectedId = useBrainStore((s) => s.selected?.id ?? null)
  const overlay = useBrainStore((s) => s.labels)
  const [textures, setTextures] = useState<{ t1: Data3DTexture; labels: Data3DTexture } | null>(null)

  useEffect(() => {
    if (slice === 'off' || textures) return
    let cancelled = false
    Promise.all([loadVolume(`${BASE}volumes/t1.bin`, LinearFilter), loadVolume(`${BASE}volumes/labels.bin`, NearestFilter)])
      .then(([t1, lab]) => {
        labelData = lab.image.data as Uint8Array
        if (!cancelled) setTextures({ t1, labels: lab })
      })
      .catch((err) => console.error('[brain-atlas] slice volumes', err))
    return () => {
      cancelled = true
    }
  }, [slice, textures])

  const palette = useMemo(() => makePalette(selectedId), [selectedId])
  const material = useMemo(() => {
    if (!textures) return null
    return new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        uT1: { value: textures.t1 },
        uLabels: { value: textures.labels },
        uPalette: { value: palette },
        uOrigin: { value: new Vector3(...originMni) },
        uDims: { value: new Vector3(...dims) },
        uOverlay: { value: 1 },
      },
    })
    // The palette and overlay are swapped in the effect below without rebuilding the material.
  }, [textures])

  useEffect(() => {
    if (!material) return
    material.uniforms.uPalette.value = palette
    material.uniforms.uOverlay.value = overlay ? 1 : 0
  }, [material, palette, overlay])

  if (slice === 'off' || !material) return null

  // Centre of the volume in scene coordinates; the plane is sized to cover it.
  const centreMni = originMni.map((o, i) => o + dims[i] / 2)
  const [cx, cy, cz] = mniToScene(centreMni)
  const pad = 4
  let position: [number, number, number]
  let rotation: [number, number, number]
  let size: [number, number]
  if (slice === 'axial') {
    position = [cx, pos - 0.05, cz]
    rotation = [Math.PI / 2, 0, 0]
    size = [dims[0] + pad, dims[1] + pad]
  } else if (slice === 'coronal') {
    position = [cx, cy, -pos - 0.05]
    rotation = [0, Math.PI, 0]
    size = [dims[0] + pad, dims[2] + pad]
  } else {
    position = [pos - 0.05, cy, cz]
    rotation = [0, -Math.PI / 2, 0]
    size = [dims[1] + pad, dims[2] + pad]
  }

  return (
    <mesh
      position={position}
      rotation={rotation}
      material={material}
      renderOrder={3}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        const mni = sceneToMni(e.point.x, e.point.y, e.point.z)
        const st = useBrainStore.getState()
        st.setCursor(mni)
        const hit = labelAt(mni)
        if (!sameSelection(st.hovered, hit)) st.hover(hit)
      }}
      onPointerOut={() => {
        const st = useBrainStore.getState()
        st.setCursor(null)
        st.hover(null)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        const hit = labelAt(sceneToMni(e.point.x, e.point.y, e.point.z))
        const st = useBrainStore.getState()
        st.select(hit && !sameSelection(st.selected, hit) ? hit : null)
      }}
    >
      <planeGeometry args={size} />
    </mesh>
  )
}
