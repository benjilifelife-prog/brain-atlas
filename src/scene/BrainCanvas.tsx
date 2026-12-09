import { Canvas } from '@react-three/fiber'
import { Environment, GizmoHelper, GizmoViewport, Lightformer } from '@react-three/drei'
import { EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useEffect, useState } from 'react'
import { useBrainStore } from '../state/useBrainStore'
import { BrainModel } from './BrainModel'
import { CameraRig, FOV, HOME_POSITION } from './CameraRig'
import { Labels } from './Labels'
import { OrientationMarks } from './OrientationMarks'
import { SlicePlane } from './SlicePlane'
import { StrokeScene } from './StrokeScene'
import { Territories } from './Territories'
import { Tracts } from './Tracts'
import { VesselLabels } from './VesselLabels'
import { Vessels } from './Vessels'

export const BACKGROUND = '#0a0b0d'

/**
 * Studio lighting for tissue: a warm key light from above-front, and soft coloured
 * panels for the reflections on the wet, clear-coated surfaces of the nuclei.
 */
function Lighting() {
  return (
    <>
      <directionalLight position={[-120, 220, -160]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005}>
        <orthographicCamera attach="shadow-camera" args={[-110, 110, 110, -110, 50, 600]} />
      </directionalLight>
      <directionalLight position={[160, -40, 120]} intensity={0.5} color="#dfe6f0" />
      <Environment resolution={256} frames={1} environmentIntensity={0.6}>
        <color attach="background" args={['#101216']} />
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={18} />
        <Lightformer form="rect" intensity={1.6} color="#e8eef8" position={[12, 2, -8]} rotation-y={-Math.PI / 2} scale={10} />
        <Lightformer form="rect" intensity={1.4} color="#f4efe8" position={[-12, -2, 6]} rotation-y={Math.PI / 2} scale={12} />
        <Lightformer form="rect" intensity={0.6} color="#9aa6b8" position={[0, -12, 0]} rotation-x={-Math.PI / 2} scale={16} />
      </Environment>
    </>
  )
}

/** Narrow screens put the sidebar in a drawer, so the orientation gizmo can sit in the corner. */
function useNarrow(): boolean {
  const query = '(max-width: 760px)'
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return narrow
}

export function BrainCanvas() {
  const narrow = useNarrow()
  const hovering = useBrainStore((s) => s.hovered !== null || s.arteryHover !== null || s.pathwayHover !== null)
  const select = useBrainStore((s) => s.select)
  const selectArtery = useBrainStore((s) => s.selectArtery)
  const selectPathway = useBrainStore((s) => s.selectPathway)
  return (
    <div className={hovering ? 'brain-canvas is-hovering' : 'brain-canvas'}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: HOME_POSITION, fov: FOV, near: 2, far: 3000 }}
        onCreated={({ gl }) => {
          // Materials carry their own clipping planes (the slice cut).
          gl.localClippingEnabled = true
        }}
        onPointerMissed={() => {
          select(null)
          selectArtery(null)
          selectPathway(null)
        }}
      >
        <color attach="background" args={[BACKGROUND]} />
        <Lighting />
        <CameraRig />
        <Suspense fallback={null}>
          <BrainModel />
          <Vessels />
          <Territories />
          <StrokeScene />
          <Tracts />
          <SlicePlane />
          <Labels />
          <OrientationMarks />
          <VesselLabels />
        </Suspense>
        {/* Anatomical axes: R (+x), S (+y), P (+z) in scene terms. */}
        <GizmoHelper alignment="bottom-left" margin={narrow ? [44, Math.round(window.innerHeight * 0.44) + 70] : [400, 80]} renderPriority={2}>
          <GizmoViewport axisColors={['#e5484d', '#46a758', '#4da3ff']} labels={['R', 'S', 'P']} labelColor="#0a0b0d" />
        </GizmoHelper>
        <EffectComposer>
          <N8AO aoRadius={6} distanceFalloff={1.2} intensity={2.4} quality="medium" halfRes />
          <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
