import type { PoolHorse, ScheduleRound } from '@/types/racing'
import { mulberry32 } from './poolSchedule'
import { SPEED_CHANGE_TYPES, MAX_HORSE_SPEED_MPS } from '@/config/speed'
import type { TimelineEvent } from '@/types/app'
import { createTimelineEvent } from '@/store/timeline'
import { AVG_MPS_FULL_RACE, GATE_STARTUP_SEC } from '@/config/racing/raceBroadcast'

function minPlausibleFinishSec(distanceMeters: number): number {
  return distanceMeters / MAX_HORSE_SPEED_MPS + 4
}

export function expectedRaceDurationSec(distanceMeters: number): number {
  return GATE_STARTUP_SEC + distanceMeters / AVG_MPS_FULL_RACE
}

export function nominalRaceSpeedMps(distanceMeters: number): number {
  const T = expectedRaceDurationSec(distanceMeters)
  return T > 0 ? distanceMeters / T : AVG_MPS_FULL_RACE
}

export function broadcastBaseSpeed(distanceMeters: number): number {
  const vNom = nominalRaceSpeedMps(distanceMeters)
  return Math.min(MAX_HORSE_SPEED_MPS, Math.min(17, Math.max(13, vNom * 0.9)))
}

export function buildFinishTimes(
  round: ScheduleRound,
  pool: PoolHorse[],
  seed: number,
): { finishTimes: number[]; winnerLane: number } {
  const rand = mulberry32(seed + round.roundIndex * 10007 + 901)
  const base = expectedRaceDurationSec(round.distanceMeters)
  const n = round.participantIndices.length
  const times: number[] = []

  for (let l = 0; l < n; l++) {
    const idx = round.participantIndices[l]
    const c = pool[idx].condition
    const jitter = (rand() - 0.5) * 5
    times.push(base * (1.04 - (c / 100) * 0.14) + jitter)
  }

  const winnerLane = round.participantIndices.indexOf(round.winnerPoolIndex)
  const otherTimes = times.filter((_, i) => i !== winnerLane)
  const secondBest = otherTimes.length ? Math.min(...otherTimes) : base

  times[winnerLane] = Math.min(times[winnerLane], secondBest * 0.985 - 0.25 - rand() * 0.55)
  times[winnerLane] = Math.max(base * 0.92, times[winnerLane])

  const floorT = minPlausibleFinishSec(round.distanceMeters)
  for (let i = 0; i < n; i++) {
    times[i] = Math.max(base * 0.88, times[i], floorT)
  }

  return { finishTimes: times, winnerLane }
}

export function buildBroadcastTimeline(
  round: ScheduleRound,
  seed: number,
): TimelineEvent[] {
  const T = expectedRaceDurationSec(round.distanceMeters)
  const d = round.distanceMeters
  const vNom = nominalRaceSpeedMps(d)
  const rand = mulberry32(seed + round.roundIndex * 5003)
  const idBase = (round.roundIndex + 1) * 1000

  const jitter = (a: number) => a + (rand() - 0.5) * (T * 0.02)

  const mk = (i: number, partial: Partial<TimelineEvent>): TimelineEvent => {
    const cap = (v: number) => Math.min(MAX_HORSE_SPEED_MPS, v)
    return createTimelineEvent({
      id: idBase + i,
      triggered: false,
      ...partial,
      targetSpeed: cap(partial.targetSpeed ?? 15),
    })
  }

  return [
    mk(1, {
      triggerAt: jitter(1.2),
      targetSpeed: Math.min(16, Math.max(12.5, vNom * 0.82 + rand() * 0.4)),
      changeType: SPEED_CHANGE_TYPES.EXPONENTIAL,
      rate: 2 + rand() * 1.2,
      label: 'Leaving the gate',
    }),
    mk(2, {
      triggerAt: jitter(T * 0.18),
      targetSpeed: Math.min(16.8, vNom * 0.94 + rand() * 0.35),
      changeType: SPEED_CHANGE_TYPES.LINEAR,
      rate: 2.2 + rand() * 0.6,
      label: 'Settling into stride',
    }),
    mk(3, {
      triggerAt: jitter(T * 0.38),
      targetSpeed: Math.min(17.4, vNom * 1.04 + rand() * 0.3),
      changeType: SPEED_CHANGE_TYPES.EASE_IN,
      rate: 2.8 + rand() * 0.6,
      label: 'Backstretch drive',
    }),
    mk(4, {
      triggerAt: jitter(T * 0.58),
      targetSpeed: Math.min(16.5, vNom * 0.96 + rand() * 0.25),
      changeType: SPEED_CHANGE_TYPES.EASE_OUT,
      rate: 2 + rand() * 0.5,
      label: 'Into the turn',
    }),
    mk(5, {
      triggerAt: jitter(T * 0.72),
      targetSpeed: Math.min(17.8, vNom * 1.08 + rand() * 0.35),
      changeType: SPEED_CHANGE_TYPES.EXPONENTIAL,
      rate: 3 + rand() * 0.5,
      label: 'Turn for home',
    }),
    mk(6, {
      triggerAt: jitter(T * 0.86),
      targetSpeed: Math.min(18.2, vNom * 1.12 + rand() * 0.25),
      changeType: SPEED_CHANGE_TYPES.SUDDEN,
      rate: 3.5,
      label: 'Final sprint',
    }),
  ].sort((a, b) => a.triggerAt - b.triggerAt)
}
