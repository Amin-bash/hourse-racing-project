import type { HorseSpeedConfig, TerrainAffinity } from '@/types/horse'

export const DEFAULT_TERRAIN_AFFINITY: TerrainAffinity = {
  track: 1.0,
  grass: 0.92,
  sand: 0.8,
  mud: 0.65,
}

export const DEFAULT_HORSE_SPEED_CONFIG: HorseSpeedConfig = {
  maxSpeed: 18,
  minSpeed: 0,
  acceleration: 4,
  deceleration: 6,
  staminaMax: 100,
  staminaDrainRate: 8,
  staminaRecoveryRate: 5,
  exhaustionThreshold: 15,
  speedVariation: 0.1,
  terrainAffinity: {},
}
