import type { HorseArchetype, HorseSpeedConfig, TerrainType } from '@/types/horse'

export interface PoolHorse {
  id: number
  name: string
  color: string
  condition: number
  specialty: TerrainType
  archetype: HorseArchetype
  effectiveSpeeds: Record<TerrainType, number>
  speedConfig: HorseSpeedConfig
}

export interface ScheduleRound {
  roundIndex: number
  distanceMeters: number
  participantIndices: number[]
  winnerPoolIndex: number
}

export type RandomFn = () => number
