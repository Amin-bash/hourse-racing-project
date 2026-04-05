import type { HorseArchetype } from '@/types/horse'
import type { TerrainAffinity, TerrainType } from '@/types/horse'

export type ArchetypeProfile = {
  label: HorseArchetype
  speedFactor: number
  staminaFactor: number
  accelFactor: number
  drainFactor: number
}

export const HORSE_ARCHETYPE_PROFILES: ArchetypeProfile[] = [
  { label: 'sprinter', speedFactor: 1.12, staminaFactor: 0.7, accelFactor: 1.2, drainFactor: 1.4 },
  { label: 'endurance', speedFactor: 0.9, staminaFactor: 1.4, accelFactor: 0.85, drainFactor: 0.6 },
  { label: 'balanced', speedFactor: 1.0, staminaFactor: 1.0, accelFactor: 1.0, drainFactor: 1.0 },
]

export const GENERATOR_TERRAINS: TerrainType[] = ['track', 'grass', 'sand', 'mud']

export const GENERATOR_BASELINE_AFFINITY: TerrainAffinity = {
  track: 1.0,
  grass: 0.92,
  sand: 0.8,
  mud: 0.65,
}

export const GENERATOR_AFFINITY_BUDGET: number = GENERATOR_TERRAINS.reduce(
  (sum, t) => sum + GENERATOR_BASELINE_AFFINITY[t],
  0,
)
