import { Suspense, lazy, useEffect, useState } from 'react'
import { MotionConfig, useReducedMotion } from 'framer-motion'
import { ResumePreview } from './ui/ResumePreview'
import Page from './ui/Page'
import { EDITING } from './editor'

const Stage = lazy(() => import('./scene/Stage'))
const StickerEditor = lazy(() => import('./ui/StickerEditor'))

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
      <ResumePreview open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </MotionConfig>
  )
}
