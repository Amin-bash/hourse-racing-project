import type { Ref } from 'vue'
import type * as THREE from 'three'
import type RacingHorse from '@/core/scene/RacingHorse'

export interface HorseSceneCameraParams {
  camera: THREE.PerspectiveCamera
  horses: RacingHorse[]
  currentTrackWidth: number
  trackLength: number
  currentSpeed: number
  cameraMode: string
  horseProgress: number[]
  horseFinishTimes: number[]
  trackedHorseId: Ref<number>
  trackedAngle: Ref<string>
  cameraPeekRemaining: Ref<number>
  cameraAngle: { current: number }
  delta: number
  emit: (event: 'update:cameraModeModel', value: string) => void
}
