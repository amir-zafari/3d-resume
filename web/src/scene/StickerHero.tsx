import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { STICKER_LIST, makeStickerCanvas } from './stickers'

// The hero: stickers float around the headline. Stickers near the pointer are pushed away, a click
// spins one, and scrolling sends them flying past the viewer. Plain DOM + CSS transforms (no WebGL),
// so it is cheap on weak machines and needs no 3D library on first load.
const CAM = 10 // virtual camera distance, used for the depth/perspective maths
const UNITS = 7.68 // the old 3D frame was this many units tall: sizes below are in those units
const DESKTOP = ['wordpress', 'laravel', 'python', 'telegram', 'android', 'barcelon', 'artifex', 'drkamandi', 'javascript', 'openai']
const PHONE = ['wordpress', 'laravel', 'telegram', 'android', 'barcelon', 'artifex', 'openai', 'code']
// phones: two tidy bands, four above the headline and four below the buttons (u = x, v = y, -1..1)
const PHONE_SLOTS = [[-0.62, 0.6], [-0.2, 0.7], [0.22, 0.58], [0.63, 0.68], [-0.63, -0.7], [-0.21, -0.62], [0.21, -0.74], [0.62, -0.63]]

function rand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const damp = (from: number, to: number, k: number, dt: number) => to + (from - to) * Math.exp(-k * dt)

interface Floater { canvas: HTMLCanvasElement; aspect: number; u: number; v: number; z: number; size: number; phase: number; tilt: number }

function build(compact: boolean): Floater[] {
  const defs = (compact ? PHONE : DESKTOP).map((id) => STICKER_LIST.find((s) => s.id === id)).filter((d): d is NonNullable<typeof d> => !!d)
  let seed = 1
  return defs.map((def, k) => {
    const { canvas, aspect } = makeStickerCanvas(def.design)
    if (compact) {
      const [u, v] = PHONE_SLOTS[k % PHONE_SLOTS.length]
      return { canvas, aspect, u, v, z: -rand(seed++) * 0.6, size: 0.74 + rand(seed++) * 0.14, phase: rand(seed++) * 6.28, tilt: (rand(seed++) - 0.5) * 0.6 }
    }
    // keep the middle clear for the headline
    let u = 0, v = 0
    for (let tries = 0; tries < 40; tries++) {
      u = rand(seed++) * 2 - 1
      v = rand(seed++) * 2 - 1
      if (Math.abs(u) > 0.58 || (Math.abs(v) > 0.72 && Math.abs(u) > 0.3)) break
    }
    return { canvas, aspect, u: u * 0.92, v: v < 0 ? v * 0.86 : v * 0.74, z: -rand(seed++) * 3.2 + 0.4, size: 0.95 + rand(seed++) * 0.4, phase: rand(seed++) * 6.28, tilt: (rand(seed++) - 0.5) * 0.7 }
  })
}

export default function StickerHero({ active, compact, progress }: { active: boolean; compact: boolean; progress: MutableRefObject<number> }) {
  const root = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const els = useRef<HTMLDivElement[]>([])
  const items = useMemo(() => build(compact), [compact])
  const spin = useRef<{ now: number; target: number }[]>([])
  const push = useRef<{ x: number; y: number }[]>([])
  const pointer = useRef({ x: 0, y: 0, nx: 0, ny: 0, on: false })
  const size = useRef({ w: 1, h: 1 })
  const start = useRef<number | null>(null)

  // put each sticker's canvas into its holder
  useEffect(() => {
    spin.current = items.map(() => ({ now: 0, target: 0 }))
    push.current = items.map(() => ({ x: 0, y: 0 }))
    items.forEach((it, i) => { const el = els.current[i]; if (el && it.canvas.parentNode !== el) el.replaceChildren(it.canvas) })
  }, [items])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const measure = () => { size.current = { w: el.offsetWidth || 1, h: el.offsetHeight || 1 } }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      pointer.current = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2, nx: ((e.clientX - r.left) / r.width) * 2 - 1, ny: ((e.clientY - r.top) / r.height) * 2 - 1, on: e.pointerType === 'mouse' }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { ro.disconnect(); window.removeEventListener('pointermove', onMove) }
  }, [])

  useEffect(() => {
    if (!active) return
    let raf = 0
    let last = performance.now()
    let sway = { x: 0, y: 0 }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      // wait for the preloader to lift before the stickers pop in
      if (start.current === null) {
        if (document.documentElement.classList.contains('is-loading')) return
        start.current = t
      }
      const { w, h } = size.current
      const unit = h / UNITS
      const p = progress.current
      const ptr = pointer.current
      items.forEach((it, i) => {
        const el = els.current[i]
        const s = spin.current[i]
        const pv = push.current[i]
        if (!el || !s || !pv) return
        const z = it.z + p * 7 // fly toward the viewer while scrolling away
        const persp = CAM / (CAM - z)
        const keep = (CAM - z) / (CAM - it.z) // the home layout fills the frame at any depth
        const spread = 1 + p * 0.9
        const hx = ((it.u * w) / 2) * spread / keep
        const hy = -((it.v * h) / 2) * spread / keep - Math.sin(t * 0.7 + it.phase) * 0.12 * unit
        // pushed away from the pointer, springing back when it leaves
        let tx = 0, ty = 0
        if (ptr.on) {
          const dx = hx - ptr.x, dy = hy - ptr.y
          const dist = Math.hypot(dx, dy) || 1
          const reach = 2.4 * unit
          if (dist < reach) { const f = Math.pow(1 - dist / reach, 2) * 1.8 * unit; tx = (dx / dist) * f; ty = (dy / dist) * f }
        }
        pv.x = damp(pv.x, tx, 6, dt)
        pv.y = damp(pv.y, ty, 6, dt)
        const appear = clamp((t - start.current! - i * 0.035) / 0.7, 0, 1)
        const pop = 1 - Math.pow(1 - appear, 3) * Math.cos(appear * Math.PI * 1.5)
        s.now = damp(s.now, s.target, 5, dt)
        const rx = (pv.y / unit) * 0.35
        const ry = (pv.x / unit) * 0.35 + s.now + Math.sin(t * 0.5 + it.phase) * 0.18
        const rz = it.tilt + Math.sin(t * 0.4 + it.phase) * 0.08
        el.style.transform = `translate3d(${(hx + pv.x).toFixed(1)}px,${(hy + pv.y).toFixed(1)}px,0) translate(-50%,-50%) rotateX(${rx.toFixed(3)}rad) rotateY(${ry.toFixed(3)}rad) rotateZ(${(-rz).toFixed(3)}rad) scale(${Math.max(0.0001, pop * persp).toFixed(3)})`
        el.style.opacity = String(clamp(1 - p * 1.3, 0, 1))
        el.style.width = `${(it.size * unit).toFixed(1)}px`
        el.style.zIndex = String(Math.round((z + 5) * 10))
      })
      // the whole field leans a little toward the pointer
      sway = { x: damp(sway.x, ptr.on ? -ptr.nx * 0.5 * unit : 0, 2, dt), y: damp(sway.y, ptr.on ? -ptr.ny * 0.3 * unit : 0, 2, dt) }
      if (layer.current) layer.current.style.transform = `translate3d(${sway.x.toFixed(1)}px,${sway.y.toFixed(1)}px,0)`
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [active, items, progress])

  return (
    <div className="sticker-hero" ref={root} aria-hidden="true">
      <div className="hs-layer" ref={layer}>
        {items.map((it, i) => (
          <div key={i} className="hs" ref={(el) => { if (el) els.current[i] = el }} style={{ aspectRatio: String(it.aspect) }}
            onClick={() => { const s = spin.current[i]; if (s) s.target += Math.PI * 2 }} />
        ))}
      </div>
    </div>
  )
}
