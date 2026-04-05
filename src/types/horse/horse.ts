export type TerrainType = 'grass' | 'sand' | 'mud' | 'track'

export type TerrainAffinity = Record<TerrainType, number>

export interface HorseSpeedConfig {
  maxSpeed: number
  minSpeed: number
  acceleration: number
  deceleration: number
  staminaMax: number
  staminaDrainRate: number
  staminaRecoveryRate: number
  exhaustionThreshold: number
  speedVariation: number
  terrainAffinity: Partial<TerrainAffinity>
}

export interface HorseState {
  speed: number
  rawSpeed: number
  stamina: number
  isExhausted: boolean
  terrain: TerrainType
  distanceTravelled: number
}
