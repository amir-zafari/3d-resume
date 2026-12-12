import * as THREE from 'three'
import { makeStickerCanvas, type Design } from './stickers'

// The sticker canvas wrapped as a three.js texture, for the 3D scenes.
export function makeStickerTexture(design: Design): { texture: THREE.CanvasTexture; aspect: number } {
  let texture: THREE.CanvasTexture | null = null
  const { canvas, aspect } = makeStickerCanvas(design, () => { if (texture) texture.needsUpdate = true })
  texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return { texture, aspect }
}
