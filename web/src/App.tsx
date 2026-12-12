import { Suspense, lazy, useEffect, useState } from 'react'
import { MotionConfig, useReducedMotion } from 'framer-motion'
import { ResumePreview } from './ui/ResumePreview'
import Page from './ui/Page'
import { EDITING } from './editor'

const Stage = lazy(() => import('./scene/Stage'))
const StickerEditor = lazy(() => import('./ui/StickerEditor'))
const ChatWidget = lazy(() => import('./chat/ChatWidget'))

// Mounts the chat assistant once the browser is idle: it is plain DOM (no 3D),
// but the first paint stays text-only even on slow phones.
function useIdleMount() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (EDITING) return
    // requestIdleCallback is missing on older Safari; fall back to a timeout.
    const idle = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback.bind(window) : null
    let timer: number
    if (idle) timer = idle(() => setMounted(true), { timeout: 4000 })
    else timer = window.setTimeout(() => setMounted(true), 1500)
    return () => {
      if (idle) window.cancelIdleCallback(timer)
      else clearTimeout(timer)
    }
  }, [])
  return mounted
}

function useCompactRendering() {
  const query = '(max-width: 640px), (pointer: coarse)'
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setCompact(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return compact
}

export default function App() {
  const [previewOpen, setPreviewOpen] = useState(false)
  const prefersReducedMotion = useReducedMotion() ?? false
  const compactRendering = useCompactRendering()
  const lowPowerRendering = compactRendering || prefersReducedMotion
  const chatMounted = useIdleMount()

  return (
    <MotionConfig reducedMotion="user">
      {/* The 3D model is only used by the sticker editor (?edit) now; the page itself has none. */}
      {EDITING && (
        <div className="scene-bg is-editing">
          <Suspense fallback={null}>
            <Stage lowPower={lowPowerRendering} active />
          </Suspense>
        </div>
      )}

      {EDITING ? <Suspense fallback={null}><StickerEditor /></Suspense> : <Page onFullResume={() => setPreviewOpen(true)} />}
      {!EDITING && chatMounted && <Suspense fallback={null}><ChatWidget /></Suspense>}
      <ResumePreview open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </MotionConfig>
  )
}
