import type { HorseSpeedConfig, TerrainType } from './horse'

export type HorseArchetype = 'sprinter' | 'endurance' | 'balanced'

export interface GeneratedHorse {
  name: string
  index: number
  specialty: TerrainType
  archetype: HorseArchetype
  config: HorseSpeedConfig
  effectiveSpeeds: Record<TerrainType, number>
}

export interface GeneratorOptions {
  baseMaxSpeed?: number
  specialtyStrength?: number
  randomArchetype?: boolean
  randomSpecialty?: boolean
  affinityNoise?: number
  speedVariation?: number
  seed?: number
}
