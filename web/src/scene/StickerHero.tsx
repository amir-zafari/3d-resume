import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { STICKER_LIST, makeStickerTexture } from './stickers'
import { gpu } from './gpu'

// The hero: every sticker from the old jacket floats around the headline. Stickers near the
// pointer are pushed away, a click spins one, and scrolling sends them flying past the camera.
const CAMERA_Z = 10
const DESKTOP = ['wordpress', 'laravel', 'python', 'telegram', 'android', 'barcelon', 'artifex', 'drkamandi', 'javascript', 'openai']
const PHONE = ['wordpress', 'laravel', 'telegram', 'android', 'barcelon', 'artifex', 'openai', 'code']
// phones: two tidy bands, four above the headline and four below the buttons (u = x, v = y, -1..1)
const PHONE_SLOTS = [[-0.62, 0.6], [-0.2, 0.7], [0.22, 0.58], [0.63, 0.68], [-0.63, -0.7], [-0.21, -0.62], [0.21, -0.74], [0.62, -0.63]]

function rand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

interface Floater {
  texture: THREE.CanvasTexture
  aspect: number
  u: number // home position in the frame, -1..1 (x) and -1..1 (y)
  v: number
  z: number
  size: number
  phase: number
  tilt: number
}

function Stickers({ compact, progress }: { compact: boolean; progress: MutableRefObject<number> }) {
  const { viewport, camera } = useThree()
  const items = useMemo<Floater[]>(() => {
    // A calm field: a handful of tools and clients, not every sticker.
    const pick = compact ? PHONE : DESKTOP
    const defs = pick.map((id) => STICKER_LIST.find((s) => s.id === id)).filter((d): d is NonNullable<typeof d> => !!d)
    const out: Floater[] = []
    let seed = 1
    for (const [k, def] of defs.entries()) {
      if (compact) {
        const { texture, aspect } = makeStickerTexture(def.design)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        const [u, v] = PHONE_SLOTS[k % PHONE_SLOTS.length]
        out.push({ texture, aspect, u, v, z: -rand(seed++) * 0.6, size: 0.74 + rand(seed++) * 0.14, phase: rand(seed++) * 6.28, tilt: (rand(seed++) - 0.5) * 0.6 })
        continue
      }
      // Find a spot that keeps the middle clear for the headline (wider gap on phones, where
      // the stickers sit above and below the text instead).
      let u = 0, v = 0
      for (let tries = 0; tries < 40; tries++) {
        u = rand(seed++) * 2 - 1
        v = rand(seed++) * 2 - 1
        const clear = compact ? Math.abs(v) > 0.5 : Math.abs(u) > 0.58 || (Math.abs(v) > 0.72 && Math.abs(u) > 0.3)
        if (clear) break
      }
      const { texture, aspect } = makeStickerTexture(def.design)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      out.push({ texture, aspect, u: u * 0.92, v: v < 0 ? v * 0.86 : v * 0.74, // keep clear of the nav bar
         z: -rand(seed++) * 3.2 + 0.4, size: (compact ? 0.85 : 0.95) + rand(seed++) * 0.4, phase: rand(seed++) * 6.28, tilt: (rand(seed++) - 0.5) * 0.7 })
    }
    return out
  }, [compact])
  useEffect(() => () => items.forEach((it) => it.texture.dispose()), [items])

  const meshes = useRef<THREE.Mesh[]>([])
  const mats = useRef<THREE.MeshBasicMaterial[]>([])
  const push = useRef(items.map(() => new THREE.Vector2()))
  const spin = useRef(items.map(() => ({ now: 0, target: 0 })))
  const start = useRef<number | null>(null)
  const pointerWorld = useMemo(() => new THREE.Vector2(), [])
  const tmp = useMemo(() => new THREE.Vector2(), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    if (start.current === null) start.current = t
    const p = progress.current
    const vw = viewport.width, vh = viewport.height
    pointerWorld.set((state.pointer.x * vw) / 2, (state.pointer.y * vh) / 2)
    items.forEach((it, i) => {
      const m = meshes.current[i]
      if (!m) return
      // where it lives, scaled for its depth so the layout fills the frame at any distance
      const depth = (CAMERA_Z - it.z) / CAMERA_Z
      const spread = 1 + p * 0.9
      const hx = (it.u * vw * depth * spread) / 2
      const hy = (it.v * vh * depth * spread) / 2 + Math.sin(t * 0.7 + it.phase) * 0.12
      // push away from the pointer (in the screen plane), springing back when it leaves
      tmp.set(hx / depth - pointerWorld.x, hy / depth - pointerWorld.y)
      const dist = tmp.length()
      const reach = 2.4
      const force = dist < reach ? Math.pow(1 - dist / reach, 2) * 1.8 : 0
      const target = tmp.normalize().multiplyScalar(force)
      const pv = push.current[i]
      pv.x = THREE.MathUtils.damp(pv.x, target.x, 6, delta)
      pv.y = THREE.MathUtils.damp(pv.y, target.y, 6, delta)
      // fly in on load, then toward the camera while scrolling away
      const appear = THREE.MathUtils.clamp((t - start.current! - i * 0.035) / 0.7, 0, 1)
      const pop = 1 - Math.pow(1 - appear, 3) * Math.cos(appear * Math.PI * 1.5) // a little overshoot
      m.position.set(hx + pv.x, hy + pv.y, it.z + p * 7)
      m.scale.setScalar(Math.max(0.0001, pop))
      const s = spin.current[i]
      s.now = THREE.MathUtils.damp(s.now, s.target, 5, delta)
      m.rotation.set(-pv.y * 0.35, pv.x * 0.35 + s.now + Math.sin(t * 0.5 + it.phase) * 0.18, it.tilt + Math.sin(t * 0.4 + it.phase) * 0.08)
      const mat = mats.current[i]
      if (mat) mat.opacity = THREE.MathUtils.clamp(1 - p * 1.3, 0, 1)
    })
    // a gentle sway of the whole field toward the pointer
    camera.position.x = THREE.MathUtils.damp(camera.position.x, state.pointer.x * 0.5, 2, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, state.pointer.y * 0.3, 2, delta)
    camera.lookAt(0, 0, 0)
  })

  const onClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    spin.current[i].target += Math.PI * 2
  }

  return (
    <>
      {items.map((it, i) => (
        <mesh key={i} ref={(m) => { if (m) meshes.current[i] = m }} onClick={onClick(i)}
          onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}>
          <planeGeometry args={[it.size, it.size / it.aspect]} />
          <meshBasicMaterial ref={(m) => { if (m) mats.current[i] = m }} map={it.texture} transparent alphaTest={0.05} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

export default function StickerHero({ active, compact, progress }: { active: boolean; compact: boolean; progress: MutableRefObject<number> }) {
  return (
    <div className="sticker-hero" aria-hidden="true">
      <Canvas
        dpr={gpu.soft ? 1 : compact ? [1, 1.5] : [1, 1.75]}
        camera={{ position: [0, 0, CAMERA_Z], fov: 42 }}
        gl={{ antialias: !gpu.soft, alpha: true }}
        frameloop={active ? 'always' : 'never'}
        resize={{ scroll: false }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
      >
        <Stickers compact={compact} progress={progress} />
      </Canvas>
    </div>
  )
}
