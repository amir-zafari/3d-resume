import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { STICKER_LIST } from './stickers'
import { makeStickerTexture } from './stickerTexture'
import { gpu } from './gpu'

// The stickers from the jacket, floating loose around the contact card. They drift, turn a little
// and lean away from the pointer.
const PICK = ['telegram', 'wordpress', 'laravel', 'android', 'python', 'n8n', 'openai', 'javascript', 'php', 'code', 'amir', 'contact', 'barcelon', 'artifex', 'atari', 'drkamandi', 'elementor', 'mashhad']

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function Floaters({ count, compact }: { count: number; compact: boolean }) {
  const { viewport, size: px } = useThree()
  const vw = viewport.width, vh = viewport.height
  const u = vh / Math.max(1, px.height) // world units per css pixel
  const defs = useMemo(() => PICK.map((id) => STICKER_LIST.find((s) => s.id === id)).filter(Boolean).slice(0, count), [count])
  const items = useMemo(
    () =>
      defs.map((def, i) => {
        const { texture, aspect } = makeStickerTexture(def!.design)
        texture.colorSpace = THREE.SRGBColorSpace
        // spread around the edges, leaving the middle clear for the text
        // (on phones the card is tall and narrow: above and below it instead)
        const side = i % 2 ? 1 : -1
        // phones: two tidy bands inside the card, four stickers each
        const col = Math.floor(i / 2) % 4
        const x = compact ? (col - 1.5) * (vw / 4.3) + (rand(i + 1) - 0.5) * 0.25 : side * (6.4 + rand(i + 1) * 2.2)
        // (the card keeps 170px free above and below the text; centre each band in it)
        const y = compact ? side * (vh / 2 - (80 + rand(i + 7) * 12) * u) : (rand(i + 7) - 0.5) * 6.4
        const z = compact ? 0 : -rand(i + 13) * 3
        const size = compact ? Math.min(84 * u, vw / 4.6) : 0.9 + rand(i + 21) * 0.7
        return { texture, aspect, x, y, z, size, phase: rand(i + 3) * 6.28, spin: (rand(i + 5) - 0.5) * 0.6 }
      }),
    [defs, compact, vw, vh, u]
  )
  useEffect(() => () => items.forEach((it) => it.texture.dispose()), [items])
  const group = useRef<THREE.Group>(null)
  const refs = useRef<THREE.Mesh[]>([])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const g = group.current
    if (g && !compact) {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, state.pointer.x * 0.18, 3, delta)
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -state.pointer.y * 0.12, 3, delta)
    }
    items.forEach((it, i) => {
      const m = refs.current[i]
      if (!m) return
      m.position.y = it.y + Math.sin(t * 0.6 + it.phase) * (compact ? 0.1 : 0.22)
      m.rotation.z = Math.sin(t * 0.4 + it.phase) * 0.18 + it.spin
      m.rotation.y = Math.sin(t * 0.5 + it.phase) * 0.35
    })
  })

  return (
    <group ref={group}>
      {items.map((it, i) => (
        <mesh key={i} ref={(m) => { if (m) refs.current[i] = m }} position={[it.x, it.y, it.z]}>
          <planeGeometry args={[it.size, it.size / it.aspect]} />
          <meshBasicMaterial map={it.texture} transparent alphaTest={0.05} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export default function StickerCloud({ active, compact }: { active: boolean; compact: boolean }) {
  return (
    <div className="sticker-cloud" aria-hidden="true">
      <Canvas
        dpr={compact || gpu.soft ? 1 : [1, 1.5]}
        camera={{ position: [0, 0, 9], fov: 45 }}
        gl={{ antialias: !gpu.soft, alpha: true }}
        frameloop={active ? 'always' : 'never'}
        resize={{ scroll: false }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
      >
        <Floaters count={compact ? 8 : 12} compact={compact} />
      </Canvas>
    </div>
  )
}
