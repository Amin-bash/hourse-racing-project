import type * as THREE from 'three'

export interface DustParticleUserData {
  active: boolean
  life: number
  maxLife: number
  vel: THREE.Vector3
}
