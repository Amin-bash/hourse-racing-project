import * as THREE from 'three'
import { LANE_NUMBER_TEXTURE_SIZE } from '@/config/track'

export function createNumberTexture(num: number, bgColor: string): THREE.CanvasTexture {
  const size = LANE_NUMBER_TEXTURE_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2d context unavailable')

  const r = 24
  ctx.fillStyle = bgColor
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(10, 10, 108, 108, r)
  } else {
    ctx.rect(10, 10, 108, 108)
  }
  ctx.fill()

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 6
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(10, 10, 108, 108, r)
  } else {
    ctx.rect(10, 10, 108, 108)
  }
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = num > 9 ? 'bold 46px Arial' : 'bold 58px Arial'
  ctx.shadowColor = 'rgba(0,0,0,0.5)'
  ctx.shadowBlur = 6
  ctx.fillText(num.toString(), 64, 66)

  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
