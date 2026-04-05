import { mulberry32 } from './poolSchedule'
import type { PaceProfileId } from '@/types/racing'
import { BROADCAST_FINISH_PROGRESS } from '@/config/racing/racePacing'

export type { PaceProfileId }

export function pacePosition(u: number, profile: PaceProfileId): number {
  const x = Math.min(1, Math.max(0, u))
  switch (profile) {
    case 'fast_start':
      return 2 * x - x * x
    case 'late_kick':
      return x * x
    default:
      return x
  }
}

export function paceDerivative(u: number, profile: PaceProfileId): number {
  const x = Math.min(1, Math.max(0, u))
  switch (profile) {
    case 'fast_start':
      return 2 - 2 * x
    case 'late_kick':
      return 2 * x
    default:
      return 1
  }
}

export function buildPaceProfiles(
  seed: number,
  laneCount: number,
  winnerLane: number,
): PaceProfileId[] {
  const rand = mulberry32(seed + 9029)
  const types: PaceProfileId[] = ['steady', 'fast_start', 'late_kick']
  const out: PaceProfileId[] = []
  for (let i = 0; i < laneCount; i++) {
    let p = types[Math.floor(rand() * 3)]!
    if (i === winnerLane && rand() > 0.35) p = 'late_kick'
    out.push(p)
  }
  return out
}

export function compareBroadcastLanes(
  i: number,
  j: number,
  progress: number[],
  finishTimes: number[],
): number {
  const pi = progress[i]!
  const pj = progress[j]!
  const fi = finishTimes[i]!
  const fj = finishTimes[j]!
  const doneI = pi >= BROADCAST_FINISH_PROGRESS
  const doneJ = pj >= BROADCAST_FINISH_PROGRESS
  if (doneI !== doneJ) return doneI ? -1 : 1
  if (doneI && doneJ) return fi - fj
  if (Math.abs(pi - pj) > 0.0005) return pj - pi
  return fi - fj
}

export function placesFromBroadcastProgress(
  progress: number[],
  finishTimes: number[],
): number[] {
  const n = progress.length
  if (n === 0 || finishTimes.length !== n) return []
  const idx = Array.from({ length: n }, (_, k) => k)
  idx.sort((i, j) => compareBroadcastLanes(i, j, progress, finishTimes))
  const placeByLane = new Array<number>(n)
  for (let r = 0; r < n; r++) placeByLane[idx[r]!] = r + 1
  return placeByLane
}
