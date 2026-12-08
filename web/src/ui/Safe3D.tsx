import { Component, Suspense, useSyncExternalStore, type ReactNode } from 'react'

import { gpu, perf } from '../scene/gpu'

// If a 3D scene throws anyway (lost context, driver bug), show the fallback instead of
// taking the whole page down with it.
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.warn('3D scene disabled:', error) }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export function Safe3D({ fallback = null, children }: { fallback?: ReactNode; children: ReactNode }) {
  const slow = useSyncExternalStore(perf.subscribe, perf.isSlow)
  if (!gpu.ok || slow) return <>{fallback}</>
  return <Boundary fallback={fallback}><Suspense fallback={fallback}>{children}</Suspense></Boundary>
}
