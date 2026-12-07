import { Component, Suspense, type ReactNode } from 'react'

// Can this device draw the 3D bits smoothly? No WebGL, a blocked GPU or a software renderer
// (SwiftShader, llvmpipe, "Microsoft Basic Render") would freeze or crash the page, so those
// get the flat version instead. Add ?3d=1 to the address to force the 3D on anyway.
const canWebGL: boolean = (() => {
  try {
    if (new URLSearchParams(location.search).get('3d') === '1') return true
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|llvmpipe|softpipe|basic render/i.test(renderer)
  } catch {
    return false
  }
})()

// If a 3D scene throws anyway (lost context, driver bug), show the fallback instead of
// taking the whole page down with it.
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.warn('3D scene disabled:', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function Safe3D({ fallback = null, children }: { fallback?: ReactNode; children: ReactNode }) {
  if (!canWebGL) return <>{fallback}</>
  return <Boundary fallback={fallback}><Suspense fallback={fallback}>{children}</Suspense></Boundary>
}
