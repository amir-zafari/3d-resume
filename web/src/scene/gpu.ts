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
