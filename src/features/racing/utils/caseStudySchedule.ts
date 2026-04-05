import type { ScheduleRound } from '@/types/racing'

export type ScheduleStepperRowState = 'done' | 'active' | 'upcoming'

export type ScheduleStepperRow = {
  round: number
  distance: number
  surface: string
  state: ScheduleStepperRowState
}

export function buildScheduleStepperRows(
  schedule: ScheduleRound[] | null | undefined,
  poolLength: number,
  resultsLength: number,
  sequenceRunning: boolean,
  currentRoundIndex: number,
  terrainForRound: (roundIndex: number) => string,
): ScheduleStepperRow[] {
  if (!schedule?.length || !poolLength) return []
  const completedCount = resultsLength
  const cur = currentRoundIndex
  return schedule.map((r: ScheduleRound) => {
    const idx = r.roundIndex
    let state: ScheduleStepperRowState
    if (idx < completedCount) state = 'done'
    else if (sequenceRunning && idx === cur) state = 'active'
    else state = 'upcoming'
    return {
      round: r.roundIndex + 1,
      distance: r.distanceMeters,
      surface: terrainForRound(r.roundIndex),
      state,
    }
  })
}
