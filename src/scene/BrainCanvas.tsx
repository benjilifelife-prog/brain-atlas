import { Environment, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, N8AO, ToneMapping, Vignette, HueSaturation } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense } from 'react'
import { useBrainStore } from '../state/useBrainStore'
import { BrainModel } from './BrainModel'
import { CameraRig, FOV, HOME_POSITION } from './CameraRig'
import { Labels } from './Labels'
import { SlicePlane } from './SlicePlane'

export const BACKGROUND = '#05060f'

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
      <directionalLight position={[160, -40, 120]} intensity={0.5} color="#8fb6ff" />
      <Environment resolution={256} frames={1} environmentIntensity={0.6}>
        <color attach="background" args={['#0a0f1e']} />
        <Lightformer form="rect" intensity={3} color="#fff2ea" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={18} />
        <Lightformer form="rect" intensity={2} color="#ff9fcf" position={[12, 2, -8]} rotation-y={-Math.PI / 2} scale={10} />
        <Lightformer form="rect" intensity={2} color="#62e3ff" position={[-12, -2, 6]} rotation-y={Math.PI / 2} scale={12} />
        <Lightformer form="rect" intensity={1} color="#7a5cff" position={[0, -12, 0]} rotation-x={-Math.PI / 2} scale={16} />
      </Environment>
    </>
  )
}

export function BrainCanvas() {
  const hovering = useBrainStore((s) => s.hovered !== null)
  const select = useBrainStore((s) => s.select)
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
        onPointerMissed={() => select(null)}
      >
        <color attach="background" args={[BACKGROUND]} />
        <Lighting />
        <CameraRig />
        <Suspense fallback={null}>
          <BrainModel />
          <SlicePlane />
          <Labels />
        </Suspense>
        <EffectComposer>
          <N8AO aoRadius={6} distanceFalloff={1.2} intensity={2.4} quality="medium" halfRes />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <HueSaturation saturation={0.12} />
          <Vignette offset={0.3} darkness={0.6} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
