import { describe, it, expect } from 'vitest'
import {
  TOTAL_POOL_HORSES,
  HORSES_PER_ROUND,
  ROUND_COUNT,
  ROUND_DISTANCES_METERS,
  HORSE_COLOR_PALETTE,
  poolHorseLabel,
} from '@/domain/racing/constants'
import {
  createHorsePool,
  buildRaceSchedule,
  formatRoundResult,
  formatRoundPlacingsSummary,
  laneHorseDisplayNumbers,
  mulberry32,
} from '@/domain/racing/poolSchedule'
import { buildFinishTimes } from '@/domain/racing/broadcast'
import { placesFromBroadcastProgress } from '@/domain/racing/pacing'
import { BROADCAST_FINISH_PROGRESS } from '@/config/racing/racePacing'

describe('racing domain (case study)', () => {
  it('creates 20 horses with unique colors and condition 1–100', () => {
    const pool = createHorsePool(42)
    expect(pool).toHaveLength(TOTAL_POOL_HORSES)
    const colors = new Set(pool.map((h) => h.color))
    expect(colors.size).toBe(TOTAL_POOL_HORSES)
    const nameSet = new Set(pool.map((h) => h.name))
    expect(nameSet.size).toBe(TOTAL_POOL_HORSES)
    const terrains = ['track', 'grass', 'sand', 'mud'] as const
    pool.forEach((h, i) => {
      expect(h.condition).toBeGreaterThanOrEqual(1)
      expect(h.condition).toBeLessThanOrEqual(100)
      expect(h.name).toBe(poolHorseLabel(i))
      expect(terrains).toContain(h.specialty)
      expect(['sprinter', 'endurance', 'balanced']).toContain(h.archetype)
      expect(h.speedConfig.maxSpeed).toBeGreaterThan(5)
      for (const t of terrains) {
        expect(h.effectiveSpeeds[t]).toBeGreaterThan(0)
      }
    })
  })

  it('uses only palette colors', () => {
    const pool = createHorsePool(99)
    for (const h of pool) {
      expect(HORSE_COLOR_PALETTE).toContain(h.color)
    }
  })

  it('builds 6 rounds with correct distances and 10 distinct horses per round', () => {
    const pool = createHorsePool(1)
    const schedule = buildRaceSchedule(pool, 2)
    expect(schedule).toHaveLength(ROUND_COUNT)
    for (let i = 0; i < ROUND_COUNT; i++) {
      expect(schedule[i].distanceMeters).toBe(ROUND_DISTANCES_METERS[i])
      expect(schedule[i].participantIndices).toHaveLength(HORSES_PER_ROUND)
      const uniq = new Set(schedule[i].participantIndices)
      expect(uniq.size).toBe(HORSES_PER_ROUND)
      schedule[i].participantIndices.forEach((idx) => {
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(TOTAL_POOL_HORSES)
      })
      expect(schedule[i].participantIndices).toContain(schedule[i].winnerPoolIndex)
    }
  })

  it('is deterministic for a fixed seed', () => {
    const a = buildRaceSchedule(createHorsePool(123), 456)
    const b = buildRaceSchedule(createHorsePool(123), 456)
    expect(a).toEqual(b)
  })

  it('formatRoundResult includes round, distance, and full finishing order', () => {
    const pool = createHorsePool(7)
    const schedule = buildRaceSchedule(pool, 8)
    const seed = 7
    const r0 = schedule[0]
    const { finishTimes } = buildFinishTimes(r0, pool, seed)
    const line = formatRoundResult(r0, pool, finishTimes)
    expect(line).toContain('Round 1')
    expect(line).toContain(String(r0.distanceMeters))
    const summary = formatRoundPlacingsSummary(r0, pool, finishTimes)
    expect(line).toContain(summary)
    const winnerName = pool[r0.winnerPoolIndex].name
    expect(summary.slice(0, 40)).toContain('1.')
    expect(summary).toContain(winnerName)
  })

  it('laneHorseDisplayNumbers uses pool indices from the active round', () => {
    const pool = createHorsePool(11)
    const schedule = buildRaceSchedule(pool, 13)
    const r0 = schedule[0]!
    const nums = laneHorseDisplayNumbers(HORSES_PER_ROUND, schedule, 0)
    expect(nums).toHaveLength(HORSES_PER_ROUND)
    expect(nums).toEqual(r0.participantIndices.map((pi) => pi + 1))
    expect(laneHorseDisplayNumbers(3, null, 0)).toEqual([1, 2, 3])
    expect(laneHorseDisplayNumbers(3, schedule, -1)).toEqual([1, 2, 3])
  })

  it('mulberry32 stays in [0,1)', () => {
    const r = mulberry32(0xdeadbeef)
    for (let i = 0; i < 500; i++) {
      const x = r()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})

describe('broadcast place order (finish times)', () => {
  it('at 100% everywhere, ranks by shorter finish time first (chronological)', () => {
    const ft = [52, 50, 51]
    const p = [100, 100, 100]
    const places = placesFromBroadcastProgress(p, ft)
    expect(places[1]).toBe(1)
    expect(places[2]).toBe(2)
    expect(places[0]).toBe(3)
  })

  it('finished horse beats higher lane still running, even if lane index would tie-break wrong', () => {
    const ft = [48, 50]
    const p = [BROADCAST_FINISH_PROGRESS, 88]
    const places = placesFromBroadcastProgress(p, ft)
    expect(places[0]).toBe(1)
    expect(places[1]).toBe(2)
  })
})
