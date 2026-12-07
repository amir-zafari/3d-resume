import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, useTexture } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { gpu } from './gpu'

// One laptop that shows the selected project on its screen. When the project changes the lid
// dips, the laptop turns a little and the new screen comes up, so every project sits in the same
// frame instead of a pile of different screenshots.
const W = 4.2 // body width
const D = 2.9 // body depth
const LID_H = 2.75
const OPEN = -0.2 // lid tilt when open (radians past upright)
const BODY = '#cdd2e2' // silver aluminium
const SCREEN_ASPECT = 3.9 / 2.44

function Laptop({ images, index }: { images: string[]; index: number }) {
  const textures = useTexture(images)
  const root = useRef<THREE.Group>(null)
  const lid = useRef<THREE.Group>(null)
  const screen = useRef<THREE.MeshBasicMaterial>(null)
  const shown = useRef(index)
  const { camera, size } = useThree()
  // Step back on narrow frames so the laptop (and its float and turn) never touches the edges.
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    // phones: the stage is full-bleed, so the laptop can come a little closer
    const back = size.width < 520 ? THREE.MathUtils.clamp(1.3 / aspect, 0.9, 1.6) : THREE.MathUtils.clamp(1.75 / aspect, 1, 1.9)
    camera.position.set(0, 2.2 * back, 9 * back)
    camera.lookAt(0, 0.75, 0)
  }, [camera, size])

  // Cover-fit every screenshot to the screen, keeping the top of the page.
  useMemo(() => {
    textures.forEach((t) => {
      const img = t.image as HTMLImageElement
      const aspect = img.width / img.height
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      if (aspect < SCREEN_ASPECT) {
        t.repeat.set(1, aspect / SCREEN_ASPECT)
        t.offset.set(0, 1 - aspect / SCREEN_ASPECT)
      } else {
        t.repeat.set(SCREEN_ASPECT / aspect, 1)
        t.offset.set((1 - SCREEN_ASPECT / aspect) / 2, 0)
      }
      t.needsUpdate = true
    })
  }, [textures])

  useEffect(() => {
    if (index === shown.current || !lid.current || !root.current) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const swap = () => {
      shown.current = index
      if (screen.current) { screen.current.map = textures[index]; screen.current.needsUpdate = true }
    }
    if (reduced) { swap(); return }
    const turn = (index > shown.current ? 1 : -1) * 0.5
    const tl = gsap.timeline()
    tl.to(lid.current.rotation, { x: 0.95, duration: 0.38, ease: 'power2.in' }, 0)
      .to(root.current.rotation, { y: `+=${turn}`, duration: 0.38, ease: 'power2.in' }, 0)
      .add(swap)
      .to(lid.current.rotation, { x: OPEN, duration: 0.7, ease: 'back.out(1.6)' })
      .to(root.current.rotation, { y: `-=${turn}`, duration: 0.7, ease: 'power3.out' }, '<')
    return () => { tl.progress(1) }
  }, [index, textures])

  // idle float and a lean toward the pointer
  useFrame((state, delta) => {
    const r = root.current
    if (!r) return
    r.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.06 - 0.55
    r.rotation.x = THREE.MathUtils.damp(r.rotation.x, 0.32 - state.pointer.y * 0.08, 3, delta)
    if (!gsap.isTweening(r.rotation)) r.rotation.y = THREE.MathUtils.damp(r.rotation.y, -0.35 + state.pointer.x * 0.25, 3, delta)
  })

  return (
    <group ref={root} rotation={[0.32, -0.35, 0]}>
      {/* body */}
      <RoundedBox args={[W, 0.16, D]} radius={0.07} smoothness={4} position={[0, 0, 0]}>
        <meshStandardMaterial color={BODY} roughness={0.32} metalness={0.35} />
      </RoundedBox>
      {/* keyboard well and trackpad */}
      <mesh position={[0, 0.081, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W - 0.5, 1.35]} />
        <meshStandardMaterial color="#9aa1b8" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.081, 0.92]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 0.82]} />
        <meshStandardMaterial color="#dde1ec" roughness={0.25} />
      </mesh>
      {/* lid, hinged at the back edge */}
      <group ref={lid} position={[0, 0.08, -D / 2 + 0.03]} rotation={[OPEN, 0, 0]}>
        <RoundedBox args={[W, LID_H, 0.09]} radius={0.06} smoothness={4} position={[0, LID_H / 2, 0]}>
          <meshStandardMaterial color={BODY} roughness={0.32} metalness={0.35} />
        </RoundedBox>
        <mesh position={[0, LID_H / 2, 0.046]}>
          <planeGeometry args={[W - 0.12, LID_H - 0.12]} />
          <meshStandardMaterial color="#11131c" roughness={0.2} />
        </mesh>
        <mesh position={[0, LID_H / 2 + 0.03, 0.048]}>
          <planeGeometry args={[3.9, 2.44]} />
          <meshBasicMaterial ref={screen} map={textures[shown.current]} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

export default function LaptopShowcase({ images, index, active, lowPower }: { images: string[]; index: number; active: boolean; lowPower: boolean }) {
  return (
    <div className="laptop-canvas" aria-hidden="true">
      <Canvas
        dpr={lowPower || gpu.soft ? 1 : [1, 1.5]}
        camera={{ position: [0, 2.2, 8.3], fov: 31 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.75, 0)}
        gl={{ antialias: !gpu.soft, alpha: true }}
        frameloop={active ? 'always' : 'never'}
        resize={{ scroll: false }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
      >
        <hemisphereLight args={['#ffffff', '#aab6ff', 1.4]} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#aab6ff" />
        <Suspense fallback={null}>
          <Laptop images={images} index={index} />
        </Suspense>
      </Canvas>
    </div>
  )
}
