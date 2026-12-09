import { useQuiz } from '../quiz/useQuiz'
import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Box3, type Mesh, Sphere, Vector3 } from 'three'
import { meshName, sidesOf } from '../data/atlas'
import { arterySides } from '../data/vessels'
import { useBrainStore, type ViewPreset } from '../state/useBrainStore'

export const FOV = 32

/** Centre of the deep nuclei in scene coordinates (MNI ≈ 0, -8, 4). */
export const TARGET = new Vector3(0, 4, 8)

const PRESETS: Record<ViewPreset, [number, number, number]> = {
  // Front-left and above: the classic textbook view of the basal ganglia.
  home: [-180, 125, -210],
  front: [0, 22, -310],
  left: [-310, 18, 8],
  right: [310, 18, 8],
  top: [0, 330, 1],
  // From the feet, anterior up: how axial CT and MRI are read (radiological convention).
  bottom: [0, -330, -1],
}

export const HOME_POSITION: [number, number, number] = [
  PRESETS.home[0] + TARGET.x,
  PRESETS.home[1] + TARGET.y,
  PRESETS.home[2] + TARGET.z,
]

/**
 * Panels cover the left of the window (sidebar) and, while something is selected, the
 * right (info card). The focal offset slides the picture sideways so the subject sits in
 * the middle of the free space. It is in world units, so it depends on the distance the
 * camera is flying to.
 */
function focalShift(distance: number, width: number, height: number, cardOpen: boolean): [number, number, number] {
  const wide = width > 820
  const left = wide ? 304 : 0
  const right = wide && cardOpen ? 432 : 0
  const shiftPx = (left + (width - right)) / 2 - width / 2
  const worldPerPx = (2 * distance * Math.tan((FOV * Math.PI) / 360)) / height
  // Phones: the card is a sheet over the bottom 44 % of the screen; lift the picture above it.
  const liftPx = width <= 760 && cardOpen ? 0.22 * height : 0
  return [-shiftPx * worldPerPx, liftPx * worldPerPx, 0]
}

function cardIsOpen(): boolean {
  const s = useBrainStore.getState()
  return useQuiz.getState().active || s.selected !== null || s.artery !== null || s.pathway !== null || (s.layer === 'stroke' && s.stroke !== null)
}

export function CameraRig() {
  const ref = useRef<CameraControls>(null)
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const structure = useBrainStore((s) => s.selected)
  const artery = useBrainStore((s) => s.artery)
  const selected = artery ?? structure
  const objectPrefix = artery ? 'vessel-' : ''
  const viewRequest = useBrainStore((s) => s.viewRequest)

  // View presets (also the first frame, without animation).
  useEffect(() => {
    const c = ref.current
    if (!c) return
    // Presets are framed for a landscape window; step back on tall, narrow screens.
    const back = Math.max(1, 0.8 / (size.width / size.height))
    const offset = PRESETS[viewRequest.preset].map((v) => v * back) as [number, number, number]
    const [x, y, z] = offset
    const animate = viewRequest.n > 0
    void c.setLookAt(x + TARGET.x, y + TARGET.y, z + TARGET.z, TARGET.x, TARGET.y, TARGET.z, animate)
    void c.setFocalOffset(...focalShift(Math.hypot(...offset), size.width, size.height, cardIsOpen()), animate)
  }, [viewRequest, size])

  // The stroke card opens and closes without a selection: keep the picture clear of it.
  const quizOpen = useQuiz((q) => q.active)
  const strokeOpen = useBrainStore((s) => (s.layer === 'stroke' && s.stroke !== null) || s.pathway !== null) || quizOpen
  useEffect(() => {
    const c = ref.current
    if (!c) return
    void c.setFocalOffset(...focalShift(c.distance, size.width, size.height, cardIsOpen()), true)
  }, [strokeOpen, size])

  // Fly to the selection, keeping the current viewing direction so the user stays oriented.
  useEffect(() => {
    const c = ref.current
    if (!c) return
    if (!selected) {
      void c.setFocalOffset(...focalShift(c.distance, size.width, size.height, cardIsOpen()), true)
      return
    }
    // While reading a slice, stay put: flying off would lose the image being read.
    if (useBrainStore.getState().slice !== 'off') {
      void c.setFocalOffset(...focalShift(c.distance, size.width, size.height, true), true)
      return
    }
    const box = new Box3()
    const sides = selected.side ? [selected.side] : artery ? arterySides(selected.id) : sidesOf(selected.id)
    const names = sides.map((s) => objectPrefix + meshName(selected.id, s))
    for (const n of names) {
      const m = scene.getObjectByName(n) as Mesh | undefined
      if (m) box.expandByObject(m)
    }
    if (box.isEmpty()) return
    const sphere = box.getBoundingSphere(new Sphere())
    const dir = c.getPosition(new Vector3()).sub(c.getTarget(new Vector3())).normalize()
    const dist = Math.min(sphere.radius * 4.5 + 70, 420)
    const eye = sphere.center.clone().addScaledVector(dir, dist)
    void c.setLookAt(eye.x, eye.y, eye.z, sphere.center.x, sphere.center.y, sphere.center.z, true)
    void c.setFocalOffset(...focalShift(dist, size.width, size.height, true), true)
  }, [selected, scene, size, artery, objectPrefix])

  return <CameraControls ref={ref} makeDefault minDistance={25} maxDistance={600} smoothTime={0.45} draggingSmoothTime={0.08} />
}
