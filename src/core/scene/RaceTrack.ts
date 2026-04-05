import * as THREE from 'three'
import { PAD_COLORS, TRACK_AXIS_INSET, LANE_MARKER_SPACING_METERS } from '@/config/track'
import type { RaceTrackBuildConfig } from '@/types/racing'
import { createNumberTexture } from './numberTexture'

export type { RaceTrackBuildConfig }

export default class RaceTrack {
  scene: THREE.Scene
  private _objects: THREE.Object3D[]

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this._objects = []
  }

  build({ numLanes, trackWidth, trackLength }: RaceTrackBuildConfig) {
    this._dispose()

    const TW = trackWidth
    const NL = numLanes
    const TL = trackLength

    this._buildGround(TW, TL)
    this._buildLaneLines(TW, NL, TL)
    this._buildBorderLines(TW, TL)
    this._buildRails(TW, TL)
    this._buildStartingGate(-TL / 2 + TRACK_AXIS_INSET, TW, NL)
    this._buildFinishLine(TL / 2 - TRACK_AXIS_INSET, TW)
    this._buildGrandstand(TW)
    this._buildDistanceMarkers(TW, TL)
  }

  addLaneMarkers(
    laneIndex: number,
    laneZ: number,
    trackLength: number,
    textureNumber: number = laneIndex + 1,
  ) {
    const colorIdx = laneIndex % PAD_COLORS.length
    const numTex = createNumberTexture(textureNumber, PAD_COLORS[colorIdx])
    const groundNumMat = new THREE.MeshBasicMaterial({ map: numTex, transparent: true, opacity: 0.5 })
    const groundNumGeo = new THREE.PlaneGeometry(1.6, 1.6)

    const maxMarkers = Math.ceil(trackLength / 40) + 1
    const laneMarkers = new THREE.InstancedMesh(groundNumGeo, groundNumMat, maxMarkers)
    laneMarkers.receiveShadow = true

    let mIdx = 0
    const dummy = new THREE.Object3D()
    for (let nx = -trackLength / 2 + TRACK_AXIS_INSET; nx < trackLength / 2; nx += LANE_MARKER_SPACING_METERS) {
      dummy.position.set(nx, 0.015, laneZ)
      dummy.rotation.x = -Math.PI / 2
      dummy.rotation.z = -Math.PI / 2
      dummy.updateMatrix()
      laneMarkers.setMatrixAt(mIdx++, dummy.matrix)
    }
    laneMarkers.count = mIdx
    this._add(laneMarkers)
  }

  dispose() {
    this._dispose()
  }

  _buildGround(TW: number, TL: number) {
    const innerGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(TL + 60, TW - 3),
      new THREE.MeshStandardMaterial({ color: 0x3a7d2c, roughness: 0.95 })
    )
    innerGrass.rotation.x = -Math.PI / 2
    innerGrass.position.y = -0.01
    this._add(innerGrass)

    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(TL + 2, TW, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.88, metalness: 0.04 })
    )
    track.rotation.x = -Math.PI / 2
    track.position.y = 0.005
    track.receiveShadow = true
    this._add(track)

    for (const sz of [-TW / 2 + 0.5, TW / 2 - 0.5]) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(TL + 2, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xd4a96a, roughness: 0.7, emissive: 0x3d2800, emissiveIntensity: 0.3 })
      )
      strip.rotation.x = -Math.PI / 2
      strip.position.set(0, 0.008, sz)
      this._add(strip)
    }
  }

  _buildLaneLines(TW: number, NL: number, TL: number) {
    const dashLen = 1.6, gapLen = 2.4
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 })

    for (let lane = 1; lane < NL; lane++) {
      const z = -TW / 2 + (lane / NL) * TW
      for (let x = -TL / 2; x < TL / 2; x += dashLen + gapLen) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(dashLen, 0.08), mat)
        dash.rotation.x = -Math.PI / 2
        dash.position.set(x + dashLen / 2, 0.018, z)
        this._add(dash)
      }
    }
  }

  _buildBorderLines(TW: number, TL: number) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
    for (const z of [-TW / 2, TW / 2]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(TL, 0.15), mat)
      line.rotation.x = -Math.PI / 2
      line.position.set(0, 0.015, z)
      this._add(line)
    }
  }

  _buildRails(TW: number, TL: number) {
    const railMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.2, metalness: 0.55, emissive: 0x222222, emissiveIntensity: 0.1 })
    const postMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.45, metalness: 0.2 })

    for (const z of [TW / 2 + 1.5, -TW / 2 - 1.5]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, TL, 8), railMat)
      rail.rotation.z = Math.PI / 2
      rail.position.set(0, 0.72, z)
      rail.castShadow = true
      this._add(rail)

      const rail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, TL, 8), railMat)
      rail2.rotation.z = Math.PI / 2
      rail2.position.set(0, 0.38, z)
      this._add(rail2)

      for (let x = -TL / 2; x <= TL / 2; x += 4) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.95, 6), postMat)
        post.position.set(x, 0.47, z)
        post.castShadow = true
        this._add(post)
      }
    }
  }

  _buildStartingGate(x: number, TW: number, NL: number) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.3, metalness: 0.5 })
    const gateMat  = new THREE.MeshStandardMaterial({ color: 0xcc3333, roughness: 0.5, metalness: 0.4 })

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, TW + 3), frameMat)
    topBar.position.set(x, 3.2, 0)
    topBar.castShadow = true
    this._add(topBar)

    for (let lane = 0; lane <= NL; lane++) {
      const z = -TW / 2 + (lane / NL) * TW
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), frameMat)
      pillar.position.set(x, 1.6, z)
      pillar.castShadow = true
      this._add(pillar)
    }

    for (let lane = 0; lane < NL; lane++) {
      const z = -TW / 2 + ((lane + 0.5) / NL) * TW
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 2.0, (TW / NL) * 0.8),
        gateMat
      )
      door.position.set(x + 0.2, 1.3, z)
      this._add(door)
    }
  }

  _buildFinishLine(x: number, TW: number) {
    const checkerSize = 0.65
    const rows = 3
    const cols = Math.ceil(TW / checkerSize)
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x111111 })

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const mat = (r + c) % 2 === 0 ? whiteMat : blackMat
        const tile = new THREE.Mesh(new THREE.PlaneGeometry(checkerSize, checkerSize), mat)
        tile.rotation.x = -Math.PI / 2
        tile.position.set(
          x + r * checkerSize - (rows * checkerSize) / 2,
          0.025,
          -TW / 2 + c * checkerSize + checkerSize / 2
        )
        this._add(tile)
      }
    }

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.1,
      metalness: 0.92,
    })
    const poleH = 6.0
    for (const pz of [-TW / 2 - 2, TW / 2 + 2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, poleH, 16), poleMat)
      pole.position.set(x, poleH / 2, pz)
      pole.castShadow = true
      this._add(pole)

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.15, 16), poleMat)
      cap.position.set(x, 0.075, pz)
      this._add(cap)

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), poleMat)
      finial.position.set(x, poleH + 0.2, pz)
      this._add(finial)
    }

    const crossbarMat = new THREE.MeshStandardMaterial({
      color: 0xc8930a,
      roughness: 0.12,
      metalness: 0.88,
    })
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, TW + 4, 12), crossbarMat)
    crossbar.rotation.x = Math.PI / 2
    crossbar.position.set(x, poleH, 0)
    crossbar.castShadow = true
    this._add(crossbar)

    const ribbonCanvas = document.createElement('canvas')
    ribbonCanvas.width = 512; ribbonCanvas.height = 64
    const rctx = ribbonCanvas.getContext('2d')!
    const grad = rctx.createLinearGradient(0, 0, 512, 0)
    grad.addColorStop(0,    'rgba(255,215,0,0)')
    grad.addColorStop(0.08, 'rgba(255,215,0,0.65)')
    grad.addColorStop(0.5,  'rgba(255,235,80,0.85)')
    grad.addColorStop(0.92, 'rgba(255,215,0,0.65)')
    grad.addColorStop(1,    'rgba(255,215,0,0)')
    rctx.fillStyle = grad
    rctx.fillRect(0, 0, 512, 64)
    rctx.fillStyle = 'rgba(20,5,0,0.55)'
    rctx.font = 'bold 40px Arial'
    rctx.textAlign = 'center'
    rctx.textBaseline = 'middle'
    rctx.fillText('FINISH', 256, 34)
    const ribbonTex = new THREE.CanvasTexture(ribbonCanvas)
    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(TW + 4, 0.65),
      new THREE.MeshBasicMaterial({ map: ribbonTex, transparent: true, opacity: 0.82, depthWrite: false })
    )
    ribbon.rotation.y = Math.PI / 2
    ribbon.position.set(x, poleH - 0.35, 0)
    this._add(ribbon)

    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xffeec0,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    for (const pz of [-TW / 2 - 2, TW / 2 + 2]) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.6, poleH * 1.8), shaftMat)
      shaft.rotation.y = Math.PI / 2
      shaft.position.set(x, poleH * 0.9, pz)
      this._add(shaft)
    }
  }


  _buildGrandstand(TW: number) {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x2a3a4a, roughness: 0.5, metalness: 0.35 })
    const roofMat  = new THREE.MeshStandardMaterial({ color: 0x1a2530, roughness: 0.3, metalness: 0.55, emissive: 0x0a1520, emissiveIntensity: 0.2 })
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x5599cc, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 })

    const standWidth = Math.max(60, TW + 20)
    const standH = 7

    const body = new THREE.Mesh(new THREE.BoxGeometry(standWidth, standH, 10), standMat)
    body.position.set(0, standH / 2, -TW / 2 - 14)
    body.castShadow = true
    body.receiveShadow = true
    this._add(body)

    const roof = new THREE.Mesh(new THREE.BoxGeometry(standWidth + 8, 0.4, 14), roofMat)
    roof.position.set(0, standH + 0.2, -TW / 2 - 14)
    roof.castShadow = true
    this._add(roof)

    const glass = new THREE.Mesh(new THREE.BoxGeometry(standWidth, standH - 0.5, 0.2), glassMat)
    glass.position.set(0, standH / 2, -TW / 2 - 9)
    this._add(glass)

    const tierColors = [0x223344, 0x1e3050, 0x1a2b44, 0x162540]
    for (let tier = 0; tier < 4; tier++) {
      const tierMesh = new THREE.Mesh(
        new THREE.BoxGeometry(standWidth - 4, 0.4, 1.8),
        new THREE.MeshStandardMaterial({ color: tierColors[tier], roughness: 0.6 })
      )
      tierMesh.position.set(0, 0.6 + tier * 1.6, -TW / 2 - 10 + tier * -1.5)
      this._add(tierMesh)

      const seatMat = new THREE.MeshBasicMaterial({ color: [0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12][tier] })
      for (let si = -standWidth / 2 + 2; si < standWidth / 2; si += 2.4) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.8), seatMat)
        seat.position.set(si, 0.9 + tier * 1.6, -TW / 2 - 10 + tier * -1.5)
        this._add(seat)
      }
    }

    const boomMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.4, metalness: 0.6 })
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 1.5, roughness: 0.1 })
    for (let bx = -standWidth / 2 + 8; bx <= standWidth / 2 - 8; bx += (standWidth - 16) / 3) {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4, 6), boomMat)
      boom.position.set(bx, standH + 2, -TW / 2 - 14)
      this._add(boom)
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.4), lampMat)
      lamp.position.set(bx, standH + 4.1, -TW / 2 - 13.5)
      lamp.rotation.x = -0.3
      this._add(lamp)
    }
  }

  _buildDistanceMarkers(TW: number, TL: number) {
    const postMat  = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.3, metalness: 0.4 })
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x0d1b2a, emissive: 0x001122, emissiveIntensity: 0.3 })

    for (let x = -TL / 2 + 30; x <= TL / 2 - 30; x += 50) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), postMat)
      post.position.set(x, 0.7, TW / 2 + 2.5)
      this._add(post)

      const board = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.08), boardMat)
      board.position.set(x, 1.55, TW / 2 + 2.5)
      this._add(board)

      const distM = Math.round((x + TL / 2))
      const dc = document.createElement('canvas')
      dc.width = 128; dc.height = 64
      const dctx = dc.getContext('2d')
      if (!dctx) throw new Error('2d context unavailable')
      dctx.fillStyle = '#0d1b2a'
      dctx.fillRect(0, 0, 128, 64)
      dctx.fillStyle = '#00e5ff'
      dctx.font = 'bold 36px Arial'
      dctx.textAlign = 'center'
      dctx.textBaseline = 'middle'
      dctx.fillText(distM + 'm', 64, 34)
      const dtex = new THREE.CanvasTexture(dc)
      const dboard = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.5),
        new THREE.MeshBasicMaterial({ map: dtex, transparent: true })
      )
      dboard.position.set(x, 1.55, TW / 2 + 2.46)
      this._add(dboard)
    }
  }

  _add(mesh: THREE.Object3D) {
    this.scene.add(mesh)
    this._objects.push(mesh)
    return mesh
  }

  _dispose() {
    this._objects.forEach((obj) => {
      this.scene.remove(obj)
      const mesh = obj as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const mat = mesh.material
      if (mat) {
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat.dispose()
      }
    })
    this._objects = []
  }
}
