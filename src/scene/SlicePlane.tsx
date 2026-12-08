import { useEffect, useMemo, useState } from 'react'
import {
  Color,
  Data3DTexture,
  DataTexture,
  DoubleSide,
  GLSL3,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { meshMeta, mniToScene, parseMeshName, sceneToMni, structureById } from '../data/atlas'
import { arterySides, familyById, territoryKeys, vessels } from '../data/vessels'
import { timeIds } from '../data/strokes'
import { keyByCode, parseBundleKey, partById, partOf, pathwayOfBundle, type TractColour } from '../data/tracts'
import { sameSelection, useBrainStore, type Selection } from '../state/useBrainStore'
import { looks } from '../stroke/imaging'
import { useLesionTexture } from '../stroke/useLesionTexture'
import { loadVolume } from './volumes'

const { dims, originMni, labels } = meshMeta.volume

/** Label volumes kept on the CPU too, so the slice can say what is under the pointer. */
let labelData: Uint8Array | null = null
let territoryData: Uint8Array | null = null
let tractData: Uint8Array | null = null

/** The fibre pathway with the most streamlines through the voxel under an MNI point. */
export function tractAt(mni: readonly number[]): Selection | null {
  if (!tractData) return null
  const [i, j, k] = mni.map((v, a) => Math.round(v - originMni[a]))
  if (i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]) return null
  const n = tractData[i + dims[0] * (j + dims[1] * k)]
  if (!n) return null
  const { bundle, side } = parseBundleKey(keyByCode[n])
  const p = pathwayOfBundle.get(bundle)
  return p ? { id: p.id, side } : null
}

/** Bundle code -> colour (by body part or by pathway); alpha marks the selected pathway. */
function makeTractPalette(mode: TractColour, active: Selection | null): DataTexture {
  const px = new Uint8Array(256 * 4)
  const c = new Color()
  keyByCode.forEach((key, code) => {
    if (!key) return
    const { bundle, side } = parseBundleKey(key)
    const pw = pathwayOfBundle.get(bundle)
    const part = partOf(bundle)
    c.set(mode === 'somatotopy' && part ? partById.get(part)!.color : (pw?.color ?? '#ffffff'))
    const o = code * 4
    px[o] = c.r * 255
    px[o + 1] = c.g * 255
    px[o + 2] = c.b * 255
    px[o + 3] = !active || (active.id === pw?.id && (!active.side || active.side === side)) ? 255 : 0
  })
  const tex = new DataTexture(px, 256, 1, RGBAFormat)
  tex.needsUpdate = true
  return tex
}

/**
 * Clicking a territory on the slice selects the artery that owns it. The thalamic
 * perforator territory has several owners; P1 is the parent of the paramedian ones.
 */
const TERRITORY_OWNER: Record<string, string> = {
  aca: 'aca', mca: 'mca', lls: 'lls', mls: 'mls', actp: 'achoroidal', pctp: 'p1',
  pca: 'p2', basilar: 'basilar', sca: 'basilar', pica: 'basilar',
}

export function territoryAt(mni: readonly number[]): string | null {
  if (!territoryData) return null
  const [i, j, k] = mni.map((v, a) => Math.round(v - originMni[a]))
  if (i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]) return null
  const n = territoryData[i + dims[0] * (j + dims[1] * k)]
  return n ? vessels.territoryLabels[n - 1] : null
}

export function labelAt(mni: readonly number[]): { id: string; side: 'L' | 'R' | null } | null {
  if (!labelData) return null
  const [i, j, k] = mni.map((v, a) => Math.round(v - originMni[a]))
  if (i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]) return null
  const n = labelData[i + dims[0] * (j + dims[1] * k)]
  return n ? parseMeshName(labels[n - 1]) : null
}

/** Territory value n -> its family colour; alpha marks the selected artery's territories. */
function makeTerritoryPalette(active: string[] | null): DataTexture {
  const px = new Uint8Array(256 * 4)
  const c = new Color()
  vessels.territoryLabels.forEach((key, i) => {
    c.set(familyById.get(key.replace(/-[LR]$/, ''))?.color ?? '#ffffff')
    const o = (i + 1) * 4
    px[o] = c.r * 255
    px[o + 1] = c.g * 255
    px[o + 2] = c.b * 255
    px[o + 3] = active === null || active.includes(key) ? 255 : 0
  })
  const tex = new DataTexture(px, 256, 1, RGBAFormat)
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
  uniform sampler3D uLesion;
  uniform float uLesionOn;
  uniform float uTintLesion;
  uniform vec2 uInf;
  uniform vec2 uBlood;
  uniform vec2 uIvh;
  in vec3 vWorld;
  out vec4 fragColor;
  void main() {
    vec3 mni = vec3(vWorld.x, -vWorld.z, vWorld.y);
    vec3 tc = (mni - uOrigin + 0.5) / uDims;
    if (any(lessThan(tc, vec3(0.0))) || any(greaterThan(tc, vec3(1.0)))) discard;
    float g = texture(uT1, tc).r;
    float label = floor(texture(uLabels, tc).r * 255.0 + 0.5);
    float lesion = uLesionOn > 0.5 ? floor(texture(uLesion, tc).r * 255.0 + 0.5) : 0.0;
    if (g < 0.5 / 255.0 && label < 0.5 && lesion < 0.5) discard;
    // Lesion appearance on simulated DWI/CT: x = 0 adds to the tissue, x = 1 replaces it.
    if (lesion > 0.5 && uTintLesion < 0.5) {
      vec2 look = lesion < 1.5 ? uInf : lesion < 2.5 ? uBlood : uIvh;
      g = clamp(look.x > 0.5 ? look.y : g + look.y, 0.0, 1.0);
    }
    // Scans are read with a narrow window: stretch the contrast (CSF black, blood near white).
    if (uTintLesion < 0.5 && g > 0.5 / 255.0) g = clamp((g - 0.14) * 1.45, 0.0, 1.0);
    // The volume holds display (sRGB) values; the renderer expects linear light.
    vec3 col = vec3(pow(g, 2.2)) * 0.92;
    if (label > 0.5) {
      vec4 p = texture(uPalette, vec2((label + 0.5) / 256.0, 0.5));
      // Tint the MRI rather than paint over it, so the real grey-white contrast shows through.
      vec3 tint = pow(p.rgb, vec3(2.2)) * (0.25 + 0.9 * pow(g, 2.2));
      col = mix(col, tint, uOverlay * (0.08 + 0.77 * p.a));
    }
    if (lesion > 0.5 && uTintLesion > 0.5) {
      vec3 tint = lesion < 1.5 ? vec3(0.42, 0.14, 1.0) : lesion < 2.5 ? vec3(0.75, 0.02, 0.03) : vec3(0.45, 0.0, 0.02);
      col = mix(col, tint * (0.35 + 0.8 * pow(g, 2.2)), 0.7);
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
  const layer = useBrainStore((s) => s.layer)
  const artery = useBrainStore((s) => s.artery)
  const imaging = useBrainStore((s) => s.imaging)
  const strokeTime = useBrainStore((s) => s.strokeTime)
  const lesionTex = useLesionTexture()
  const [modalityTex, setModalityTex] = useState<Partial<Record<'ct' | 'dwi', Data3DTexture>>>({})
  const [textures, setTextures] = useState<{ t1: Data3DTexture; labels: Data3DTexture } | null>(null)
  const inStroke = layer === 'stroke'

  useEffect(() => {
    if (slice === 'off' || !inStroke || imaging === 't1' || modalityTex[imaging]) return
    loadVolume(imaging)
      .then((t) => setModalityTex((m) => ({ ...m, [imaging]: t })))
      .catch((err) => console.error('[brain-atlas] imaging volume', err))
  }, [slice, inStroke, imaging, modalityTex])
  const [territoryTex, setTerritoryTex] = useState<Data3DTexture | null>(null)
  const [tractTex, setTractTex] = useState<Data3DTexture | null>(null)
  const tractColour = useBrainStore((s) => s.tractColour)
  const pathway = useBrainStore((s) => s.pathway)

  useEffect(() => {
    if (slice === 'off' || layer !== 'tracts' || tractTex) return
    loadVolume('tracts')
      .then((t) => {
        tractData = t.image.data as Uint8Array
        setTractTex(t)
      })
      .catch((err) => console.error('[brain-atlas] tract volume', err))
  }, [slice, layer, tractTex])

  useEffect(() => {
    if (slice === 'off' || layer !== 'vessels' || territoryTex) return
    loadVolume('territories')
      .then((t) => {
        territoryData = t.image.data as Uint8Array
        setTerritoryTex(t)
      })
      .catch((err) => console.error('[brain-atlas] territory volume', err))
  }, [slice, layer, territoryTex])

  useEffect(() => {
    if (slice === 'off' || textures) return
    let cancelled = false
    Promise.all([loadVolume('t1'), loadVolume('labels')])
      .then(([t1, lab]) => {
        labelData = lab.image.data as Uint8Array
        if (!cancelled) setTextures({ t1, labels: lab })
      })
      .catch((err) => console.error('[brain-atlas] slice volumes', err))
    return () => {
      cancelled = true
    }
  }, [slice, textures])

  const showTerritories = layer === 'vessels' && territoryTex !== null
  const showTracts = layer === 'tracts' && tractTex !== null
  const activeTerritories = useMemo(() => (artery ? territoryKeys(artery.id, artery.side) : null), [artery])
  const palette = useMemo(
    () =>
      showTracts
        ? makeTractPalette(tractColour, pathway)
        : showTerritories
          ? makeTerritoryPalette(activeTerritories)
          : makePalette(selectedId),
    [showTracts, tractColour, pathway, showTerritories, activeTerritories, selectedId],
  )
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
        uLesion: { value: textures.labels },
        uLesionOn: { value: 0 },
        uTintLesion: { value: 1 },
        uInf: { value: new Vector2() },
        uBlood: { value: new Vector2() },
        uIvh: { value: new Vector2() },
      },
    })
    // The palette and overlay are swapped in the effect below without rebuilding the material.
  }, [textures])

  useEffect(() => {
    if (!material || !textures) return
    material.uniforms.uPalette.value = palette
    material.uniforms.uLabels.value = showTracts ? tractTex : showTerritories ? territoryTex : textures.labels
    // Territories cover the whole slice, so they are tinted more lightly than the small nuclei.
    material.uniforms.uOverlay.value = overlay ? (showTerritories ? 0.62 : showTracts ? 0.85 : 1) : 0

    // Stroke layer: simulated scan underneath, lesion at the chosen time, no anatomy colours on a scan.
    const scan = inStroke && imaging !== 't1' ? modalityTex[imaging] : undefined
    material.uniforms.uT1.value = scan ?? textures.t1
    const lesionOn = inStroke && lesionTex !== null
    material.uniforms.uLesionOn.value = lesionOn ? 1 : 0
    if (lesionTex) material.uniforms.uLesion.value = lesionTex
    material.uniforms.uTintLesion.value = !scan ? 1 : 0
    if (inStroke && scan) material.uniforms.uOverlay.value = 0
    const l = looks(imaging, timeIds[strokeTime])
    const set = (u: string, look: { op: string; value: number }) => (material.uniforms[u].value as Vector2).set(look.op === 'abs' ? 1 : 0, look.value)
    set('uInf', l.infarct)
    set('uBlood', l.blood)
    set('uIvh', l.ivh)
  }, [material, palette, overlay, showTerritories, territoryTex, showTracts, tractTex, textures, inStroke, imaging, modalityTex, lesionTex, strokeTime])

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
        if (st.layer === 'vessels') {
          const t = territoryAt(mni)
          if (t !== st.territoryHover) st.hoverTerritory(t)
          return
        }
        if (st.layer === 'tracts') {
          const t = tractAt(mni)
          if (!sameSelection(st.pathwayHover, t)) st.hoverPathway(t)
          return
        }
        const hit = labelAt(mni)
        if (!sameSelection(st.hovered, hit)) st.hover(hit)
      }}
      onPointerOut={() => {
        const st = useBrainStore.getState()
        st.setCursor(null)
        st.hover(null)
        st.hoverTerritory(null)
        st.hoverPathway(null)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        const mni = sceneToMni(e.point.x, e.point.y, e.point.z)
        const st = useBrainStore.getState()
        if (st.layer === 'vessels') {
          const t = territoryAt(mni)
          let owner: Selection | null = null
          if (t) {
            const id = TERRITORY_OWNER[t.replace(/-[LR]$/, '')]
            // The ACA beyond A1 and the basilar are drawn as single midline vessels.
            owner = { id, side: arterySides(id)[0] === null ? null : t.endsWith('-L') ? 'L' : 'R' }
          }
          st.selectArtery(owner && !sameSelection(st.artery, owner) ? owner : null)
          return
        }
        if (st.layer === 'tracts') {
          const t = tractAt(mni)
          st.selectPathway(t && !sameSelection(st.pathway, t) ? t : null)
          return
        }
        const hit = labelAt(mni)
        st.select(hit && !sameSelection(st.selected, hit) ? hit : null)
      }}
    >
      <planeGeometry args={size} />
    </mesh>
  )
}
