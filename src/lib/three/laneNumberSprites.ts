import * as THREE from 'three'

export function disposeLaneLabelSprite(sprite: THREE.Sprite) {
  sprite.removeFromParent()
  const m = sprite.material as THREE.SpriteMaterial
  m.map?.dispose()
  m.dispose()
}

function drawPlaceNumberTexture(place: number, accentCssColor: string): THREE.CanvasTexture {
  const W = 96
  const H = 96
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }
  ctx.fillStyle = 'rgba(8,10,14,0.88)'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = accentCssColor
  ctx.lineWidth = 5
  ctx.strokeRect(3, 3, W - 6, H - 6)
  ctx.fillStyle = '#f4f4f5'
  const text = String(place)
  ctx.font =
    text.length >= 2
      ? 'bold 44px ui-monospace, "Cascadia Mono", "Courier New", monospace'
      : 'bold 52px ui-monospace, "Cascadia Mono", "Courier New", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, W / 2, H / 2 + 4)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createLaneNumberSprite(place: number, accentCssColor: string): THREE.Sprite {
  const tex = drawPlaceNumberTexture(place, accentCssColor)
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(mat)
  sprite.center.set(0.5, 0.08)
  sprite.scale.set(1.45, 1.45, 1)
  sprite.position.set(0, 3.05, 0)
  sprite.renderOrder = 5
  return sprite
}

export function updateLaneNumberSprite(sprite: THREE.Sprite, place: number, accentCssColor: string) {
  const mat = sprite.material as THREE.SpriteMaterial
  mat.map?.dispose()
  mat.map = drawPlaceNumberTexture(place, accentCssColor)
  mat.map.needsUpdate = true
}
