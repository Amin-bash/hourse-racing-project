import type { Store } from 'vuex'
import type { PoolHorse, ScheduleRound } from '@/types/racing'
import type { HorseState } from '@/types/horse'
import type { PaceProfileId } from '@/types/racing'
import type { SpeedChangeType } from '@/config/speed'
import type { TimelineEvent, NextEventForm } from '@/types/app'

export type { TimelineEvent, NextEventForm }

export interface RacingState {
  pool: PoolHorse[]
  schedule: ScheduleRound[] | null
  scheduleSeed: number
  results: string[]
  sequenceRunning: boolean
  currentRoundIndex: number
  activeRoundColors: string[] | null
  raceClock: number
  horseFinishTimes: number[]
  horseProgress: number[]
  horsePaceProfiles: PaceProfileId[]
  winnerLane: number
  horseSimStates: HorseState[]
}

export interface RootState {
  horseX: number
  currentSpeed: number
  targetSpeed: number
  baseSpeed: number
  changeType: SpeedChangeType
  transitionRate: number
  isTransitioning: boolean
  isRunning: boolean
  simulationTime: number
  wallElapsedSec: number
  wallClockEpochMs: number | null
  wallClockAccumSec: number
  gaitPhase: number
  numHorses: number
  trackLength: number
  timeline: TimelineEvent[]
  nextEventForm: NextEventForm
  racing: RacingState
}

export type AppStore = Store<RootState>
