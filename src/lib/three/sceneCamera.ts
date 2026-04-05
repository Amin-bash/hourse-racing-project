import * as THREE from 'three'
import { compareBroadcastLanes } from '@/domain/racing/pacing'
import { MAX_HORSE_SPEED_MPS } from '@/config/speed'
import type { HorseSceneCameraParams } from '@/types/scene'

export type { HorseSceneCameraParams } from '@/types/scene'

export function updateHorseSceneCamera(p: HorseSceneCameraParams): number {
  const {
    camera,
    horses,
    currentTrackWidth: TW,
    trackLength: TL,
    currentSpeed,
    cameraMode: mode,
    horseProgress: prog,
    horseFinishTimes: ftCam,
    trackedHorseId,
    trackedAngle,
    cameraPeekRemaining,
    cameraAngle,
    delta,
    emit,
  } = p

  if (horses.length === 0) return -1

  const speed = Math.min(MAX_HORSE_SPEED_MPS, currentSpeed)

  let minX = Infinity
  let maxX = -Infinity
  let sumZ = 0
  for (const h of horses) {
    const px = h.root.position.x
    minX = Math.min(minX, px)
    maxX = Math.max(maxX, px)
    sumZ += h.root.position.z
  }
  const clusterCx = (minX + maxX) * 0.5
  const clusterCz = sumZ / horses.length
  const clusterSpan = Math.max(maxX - minX, 5)

  const multiProg = prog.length === horses.length && horses.length > 1
  let focusX = clusterCx
  let focusZ = clusterCz
  let primaryLane = 0
  if (multiProg) {
    const ranked =
      ftCam.length === prog.length
        ? [...prog.map((pr, i) => ({ p: pr, i }))]
          .sort((a, b) => compareBroadcastLanes(a.i, b.i, prog, ftCam))
          .map((x) => x.i)
        : [...prog.map((pr, i) => ({ p: pr, i }))]
          .sort((a, b) => b.p - a.p)
          .map((x) => x.i)
    primaryLane = ranked[0]!
    const i0 = ranked[0]!
    const i1 = ranked[1] ?? ranked[0]!
    const p0 = horses[i0]!.root.position
    const p1 = horses[i1]!.root.position
    focusX = (p0.x + p1.x) * 0.5
    focusZ = (p0.z + p1.z) * 0.5
  } else {
    focusX = horses[0]!.root.position.x
    focusZ = horses[0]!.root.position.z
  }
  const leaderPos = horses[primaryLane]!.root.position

  const avgX = clusterCx
  const avgZ = clusterCz
  const hp = leaderPos
  const trackX = multiProg ? maxX : avgX
  const easeCam = (slowRate: number, raceRate: number) =>
    1 - Math.exp(-delta * (multiProg ? raceRate : slowRate))

  let effectiveMode = mode
  if (trackedHorseId.value === -1 && mode !== 'free' && mode !== 'leaders') {
    const prevPeek = cameraPeekRemaining.value
    cameraPeekRemaining.value = Math.max(0, cameraPeekRemaining.value - delta)
    if (prevPeek > 0 && cameraPeekRemaining.value <= 0) {
      emit('update:cameraModeModel', 'leaders')
    }
    if (cameraPeekRemaining.value <= 0) {
      effectiveMode = 'leaders'
    }
  }

  if (trackedHorseId.value !== -1) {
    const targetHorse = horses[trackedHorseId.value]
    if (targetHorse) {
      const thp = targetHorse.root.position
      const angle = trackedAngle.value
      const targetPos = new THREE.Vector3()

      if (angle === 'left') {
        targetPos.set(thp.x, thp.y + 2.5, thp.z - 7)
      } else if (angle === 'right') {
        targetPos.set(thp.x, thp.y + 2.5, thp.z + 7)
      } else if (angle === 'front') {
        targetPos.set(thp.x + 8, thp.y + 2, thp.z)
      } else if (angle === 'back') {
        targetPos.set(thp.x - 7, thp.y + 3, thp.z)
      } else if (angle === 'top') {
        targetPos.set(thp.x, thp.y + 12, thp.z)
      } else if (angle === 'bottom') {
        targetPos.set(thp.x + 4, thp.y + 0.2, thp.z + 4)
      }

      const trackLerp = Math.min(1, delta * (multiProg ? 22 : 10))
      camera.position.lerp(targetPos, trackLerp)

      if (angle === 'top') {
        camera.lookAt(thp.x, thp.y, thp.z)
      } else if (angle === 'bottom') {
        camera.lookAt(thp.x, thp.y + 1.8, thp.z - 2)
      } else {
        camera.lookAt(thp.x, thp.y + 1.4, thp.z)
      }
      return trackedHorseId.value
    }
  }

  if (mode === 'free') return -1

  const widthScale = Math.max(1, TW / 30)

  if (effectiveMode === 'leaders') {
    const zPull = TW / 2 + 4 + Math.min(20, clusterSpan * 0.5 + TL * 0.009)
    const mountX = multiProg ? focusX + (maxX - focusX) * 0.55 : focusX
    const lookX = multiProg ? maxX : focusX
    const target = new THREE.Vector3(mountX, 2.65 + widthScale * 0.26, focusZ + zPull)
    camera.position.lerp(target, easeCam(2.85, 22))
    camera.lookAt(lookX, 1.35, focusZ)
    return primaryLane
  }

  if (effectiveMode === 'follow') {
    const target = new THREE.Vector3(hp.x - 6 * widthScale, 3.0 + speed * 0.06, hp.z + 8 * widthScale)
    camera.position.lerp(target, easeCam(2.8, 20))
    camera.lookAt(hp.x + 4, 1.2, avgZ)
  } else if (effectiveMode === 'rear') {
    const target = new THREE.Vector3(trackX - 12 * widthScale, 2.8 + speed * 0.04 + widthScale, avgZ)
    camera.position.lerp(target, Math.min(1, delta * (multiProg ? 12 : 5)))
    camera.lookAt(trackX + 8, 1.5, avgZ)
  } else if (effectiveMode === 'side') {
    const zPull = TW / 2 + 5 + Math.min(24, TL * 0.011)
    const target = new THREE.Vector3(trackX, 2.75 + widthScale * 0.28, avgZ + zPull)
    camera.position.lerp(target, easeCam(2.6, 18))
    camera.lookAt(trackX, 1.35, avgZ)
  } else if (effectiveMode === 'jockey') {
    const riderH = 3.6 + Math.min(speed, MAX_HORSE_SPEED_MPS) * 0.012
    const forwardLean = 0.8 + speed * 0.04
    const target = new THREE.Vector3(hp.x - 1.2, hp.y + riderH, hp.z)
    camera.position.lerp(target, Math.min(1, delta * (multiProg ? 30 : 18)))
    camera.lookAt(hp.x + forwardLean + 22, hp.y + 1.55, hp.z)
  } else if (effectiveMode === 'overhead') {
    const h = 16 + Math.min(TW * 0.45, clusterSpan * 1.2)
    const target = new THREE.Vector3(trackX, h + speed * 0.15, avgZ + 2)
    camera.position.lerp(target, Math.min(1, delta * (multiProg ? 9 : 3)))
    camera.lookAt(trackX, 0, avgZ)
  } else if (effectiveMode === 'grandstand') {
    const target = new THREE.Vector3(trackX + 5, 5 + widthScale * 1.5, -TW / 2 - 10 - widthScale * 5)
    camera.position.lerp(target, easeCam(2.4, 16))
    camera.lookAt(trackX, 1.0, avgZ + 3)
  } else if (effectiveMode === 'cinematic') {
    cameraAngle.current += delta * 0.15
    const r = (10 + Math.sin(cameraAngle.current * 0.3) * 3 + clusterSpan * 0.12) * widthScale
    const target = new THREE.Vector3(
      trackX + Math.sin(cameraAngle.current) * r,
      3.5 + Math.sin(cameraAngle.current * 0.25) * 2,
      avgZ + Math.cos(cameraAngle.current) * r,
    )
    camera.position.lerp(target, Math.min(1, delta * (multiProg ? 5 : 2.5)))
    camera.lookAt(trackX, 1.4, avgZ)
  } else if (effectiveMode === 'static_start') {
    const target = new THREE.Vector3(clusterCx - 18, 14, clusterCz + TW / 2 + 22)
    camera.position.lerp(target, delta * 3)
    camera.lookAt(clusterCx, 1.1, clusterCz)
  } else if (effectiveMode === 'static_mid') {
    const target = new THREE.Vector3(clusterCx, 14, clusterCz + TW / 2 + 24)
    camera.position.lerp(target, delta * 3)
    camera.lookAt(clusterCx, 1.1, clusterCz)
  } else if (effectiveMode === 'static_finish') {
    const target = new THREE.Vector3(clusterCx + 18, 14, clusterCz + TW / 2 + 22)
    camera.position.lerp(target, delta * 3)
    camera.lookAt(clusterCx, 1.1, clusterCz)
  } else {
    const target = new THREE.Vector3(
      clusterCx,
      Math.max(TL * 0.35, TW * 1.1, clusterSpan * 1.5) + 14,
      clusterCz,
    )
    camera.position.lerp(target, delta * 3)
    camera.lookAt(clusterCx, 0, clusterCz)
  }
  return primaryLane
}
