import { create } from 'zustand'
import { TOUR } from './data/tour'

const LAST = TOUR.length - 1
const clamp = (step: number) => Math.min(LAST, Math.max(0, step))

// The camera step is driven by scrolling the hero (ui/Page.tsx); section anchors own the URL hash.

interface TourState {
  step: number
  go: (step: number) => void
  next: () => void
  prev: () => void
}

export const useTour = create<TourState>((set, get) => ({
  step: 0,
  go: (step) => {
    const target = clamp(step)
    if (target === get().step) return
    set({ step: target })
  },
  next: () => get().go(get().step + 1),
  prev: () => get().go(get().step - 1),
}))
