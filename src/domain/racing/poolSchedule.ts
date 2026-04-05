import type { PoolHorse, ScheduleRound, RandomFn } from '@/types/racing'
import type { TerrainType } from '@/types/horse'
import { generateHorses } from '@/domain/horse/HorseGenerator'
import {
  TOTAL_POOL_HORSES,
  HORSES_PER_ROUND,
  ROUND_COUNT,
  ROUND_DISTANCES_METERS,
  HORSE_COLOR_PALETTE,
  poolHorseLabel,
} from './constants'

export function terrainForRound(roundIndex: number): TerrainType {
  const cycle: TerrainType[] = ['track', 'grass', 'sand', 'mud']
  return cycle[roundIndex % cycle.length]!
}

export function laneHorseDisplayNumbers(
  laneCount: number,
  schedule: readonly ScheduleRound[] | null | undefined,
  currentRoundIndex: number,
): number[] {
  if (!schedule || currentRoundIndex < 0 || currentRoundIndex >= schedule.length) {
    return Array.from({ length: laneCount }, (_, i) => i + 1)
  }
  const round = schedule[currentRoundIndex]!
  if (round.participantIndices.length !== laneCount) {
    return Array.from({ length: laneCount }, (_, i) => i + 1)
  }
  return round.participantIndices.map((pi) => pi + 1)
}

export function mulberry32(seed: number): RandomFn {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleInPlace<T>(arr: T[], rand: RandomFn): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
}

export function createHorsePool(seed = Date.now()): PoolHorse[] {
  const rand = mulberry32(seed)
  const colors = [...HORSE_COLOR_PALETTE]
  shuffleInPlace(colors, rand)

  const names = Array.from({ length: TOTAL_POOL_HORSES }, (_, i) => poolHorseLabel(i))
  const generated = generateHorses(names, { seed: seed + 7919 })

  const pool: PoolHorse[] = []
  for (let i = 0; i < TOTAL_POOL_HORSES; i++) {
    const g = generated[i]!
    pool.push({
      id: i,
      name: g.name,
      color: colors[i % colors.length],
      condition: 1 + Math.floor(rand() * 100),
      specialty: g.specialty,
      archetype: g.archetype,
      effectiveSpeeds: g.effectiveSpeeds,
      speedConfig: g.config,
    })
  }
  return pool
}

function pickDistinctIndices(count: number, max: number, rand: RandomFn): number[] {
  const bag = Array.from({ length: max }, (_, i) => i)
  shuffleInPlace(bag, rand)
  return bag.slice(0, count).sort((a, b) => a - b)
}

function pickWinnerIndex(participantIndices: number[], conditions: number[], rand: RandomFn): number {
  let best = participantIndices[0]
  let bestScore = -Infinity
  for (const idx of participantIndices) {
    const score = conditions[idx] + rand() * 20
    if (score > bestScore) {
      bestScore = score
      best = idx
    }
  }
  return best
}

export function buildRaceSchedule(pool: PoolHorse[], seed = Date.now()): ScheduleRound[] {
  if (pool.length !== TOTAL_POOL_HORSES) {
    throw new Error(`Pool must have ${TOTAL_POOL_HORSES} horses`)
  }
  const rand = mulberry32(seed)
  const conditions = pool.map((h) => h.condition)
  const schedule: ScheduleRound[] = []

  for (let r = 0; r < ROUND_COUNT; r++) {
    const participantIndices = pickDistinctIndices(HORSES_PER_ROUND, TOTAL_POOL_HORSES, rand)
    const winnerPoolIndex = pickWinnerIndex(participantIndices, conditions, rand)
    schedule.push({
      roundIndex: r,
      distanceMeters: ROUND_DISTANCES_METERS[r],
      participantIndices,
      winnerPoolIndex,
    })
  }
  return schedule
}

export function roundFinishingOrderLabels(
  round: ScheduleRound,
  pool: PoolHorse[],
  finishTimes: number[],
): string[] {
  const n = round.participantIndices.length
  const lanes = Array.from({ length: n }, (_, i) => i)
  lanes.sort((a, b) => {
    const ta = finishTimes[a] ?? Number.POSITIVE_INFINITY
    const tb = finishTimes[b] ?? Number.POSITIVE_INFINITY
    if (ta !== tb) return ta - tb
    return a - b
  })
  return lanes.map((lane, rank) => {
    const pi = round.participantIndices[lane]!
    const name = pool[pi]?.name ?? poolHorseLabel(pi)
    return `${rank + 1}. ${name}`
  })
}

export function formatRoundPlacingsSummary(
  round: ScheduleRound,
  pool: PoolHorse[],
  finishTimes: number[],
): string {
  return roundFinishingOrderLabels(round, pool, finishTimes).join('; ')
}

export function formatRoundResult(
  round: ScheduleRound,
  pool: PoolHorse[],
  finishTimes: number[],
): string {
  const summary = formatRoundPlacingsSummary(round, pool, finishTimes)
  return `Round ${round.roundIndex + 1} (${round.distanceMeters}m): ${summary}.`
}
