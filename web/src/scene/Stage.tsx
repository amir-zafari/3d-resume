import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import Scene from './Scene'
import { EDITING } from '../editor'

// The hero's 3D scene, loaded as its own chunk so the page text shows before three.js arrives.
export default function Stage({ lowPower, active }: { lowPower: boolean; active: boolean }) {
  return (
    <Canvas
      shadows={false}
      dpr={lowPower ? 1 : [1, 1.25]}
      camera={{ position: [0, 5, 19], fov: 39, near: 0.1, far: 500 }}
      gl={{ antialias: !lowPower, stencil: false, depth: true, powerPreference: lowPower ? 'low-power' : 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
      frameloop={active || EDITING ? 'always' : 'never'}
      // The canvas is fixed to the viewport, so scrolling never moves it: skip re-measuring on scroll.
      resize={{ scroll: false }}
    >
      <color attach="background" args={['#dde2f1']} />
      <Suspense fallback={null}>
        <Scene lowPower={lowPower} />
      </Suspense>
    </Canvas>
  )
}
