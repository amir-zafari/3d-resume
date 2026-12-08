// What the device can draw. `ok`: WebGL works at all (otherwise the 3D scenes are skipped).
// `soft`: it is drawn by the CPU (SwiftShader, llvmpipe, Microsoft Basic Render) or the GPU is
// weak, so the scenes render at 1x pixel ratio without antialiasing to stay light.
export const gpu = (() => {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return { ok: false, soft: true }
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    const soft = /swiftshader|llvmpipe|softpipe|basic render/i.test(renderer) || (navigator.hardwareConcurrency || 8) <= 2
    return { ok: true, soft }
  } catch {
    return { ok: false, soft: true }
  }
})()

// Runtime check: some machines report a real GPU but still cannot keep up with three canvases.
// A few seconds after load we sample frame times once; if the page is crawling, the 3D scenes are
// swapped for their flat versions (and a hint is logged). ?3d=1 skips the check.
let slow = false
const subs = new Set<() => void>()
export const perf = {
  subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn) } },
  isSlow: () => slow,
}
function markSlow() {
  if (slow) return
  slow = true
  console.info('Page was slow on this device, so the 3D scenes switched to their light version.')
  subs.forEach((fn) => fn())
}
if (typeof window !== 'undefined' && gpu.ok && new URLSearchParams(location.search).get('3d') !== '1') {
  const sample = () => {
    if (document.visibilityState !== 'visible') { setTimeout(sample, 2000); return }
    const times: number[] = []
    let last = performance.now()
    const tick = (now: number) => {
      times.push(now - last)
      last = now
      if (times.length < 45) { requestAnimationFrame(tick); return }
      if (document.visibilityState !== 'visible') return // hidden halfway: not a fair sample
      times.sort((a, b) => a - b)
      if (times[Math.floor(times.length / 2)] > 45) markSlow() // under ~22 fps
    }
    requestAnimationFrame(tick)
  }
  window.addEventListener('load', () => setTimeout(sample, 2500), { once: true })
}
