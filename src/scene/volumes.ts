import { Data3DTexture, LinearFilter, NearestFilter, RedFormat, UnsignedByteType } from 'three'
import { meshMeta } from '../data/atlas'

const BASE = import.meta.env.BASE_URL
const { dims } = meshMeta.volume

export type VolumeName = 't1' | 'labels' | 'territories' | 'tracts' | 'ct' | 'dwi'
const LINEAR: VolumeName[] = ['t1', 'ct', 'dwi']

export function makeVolumeTexture(data: Uint8Array, linear: boolean): Data3DTexture {
  if (data.length !== dims[0] * dims[1] * dims[2]) throw new Error(`volume: ${data.length} bytes, expected ${dims.join('×')}`)
  const tex = new Data3DTexture(data, dims[0], dims[1], dims[2])
  tex.format = RedFormat
  tex.type = UnsignedByteType
  tex.minFilter = linear ? LinearFilter : NearestFilter
  tex.magFilter = linear ? LinearFilter : NearestFilter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}

const cache = new Map<string, Promise<Data3DTexture>>()

/** Each slice-grid volume is fetched once and shared. */
export function loadVolume(name: VolumeName): Promise<Data3DTexture> {
  let p = cache.get(name)
  if (!p) {
    p = fetch(`${BASE}volumes/${name}.bin`)
      .then((r) => r.arrayBuffer())
      .then((b) => makeVolumeTexture(new Uint8Array(b), LINEAR.includes(name)))
    cache.set(name, p)
  }
  return p
}

let masks: Promise<Uint32Array> | null = null

/** All lesion masks, run-length encoded (see tools/atlas/build_lesions.py). */
export function loadLesionMasks(): Promise<Uint32Array> {
  masks ??= fetch(`${BASE}lesions/masks.bin`)
    .then((r) => r.arrayBuffer())
    .then((b) => new Uint32Array(b))
  return masks
}
