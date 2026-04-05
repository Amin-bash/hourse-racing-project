import { describe, it, expect } from 'vitest'
import { Horse, createHorse } from '@/domain/horse/Horse'
import { generateHorses, rankByTerrain } from '@/domain/horse/HorseGenerator'

describe('Horse speed model', () => {
  it('createHorse applies terrain multiplier to effective speed', () => {
    const h = createHorse('Test', {
      maxSpeed: 10,
      speedVariation: 0,
      terrainAffinity: { mud: 0.5, track: 1, grass: 1, sand: 1 },
    })
    h.setTerrain('mud')
    h.setTargetSpeed(10)
    h.update(1)
    const s = h.getState()
    expect(s.rawSpeed).toBeGreaterThan(0)
    expect(s.speed).toBeLessThan(s.rawSpeed)
  })

  it('exhaustion forces target toward min speed', () => {
    const h = new Horse('Tired', {
      maxSpeed: 20,
      minSpeed: 0,
      acceleration: 100,
      deceleration: 100,
      staminaMax: 20,
      staminaDrainRate: 500,
      staminaRecoveryRate: 0,
      exhaustionThreshold: 15,
      speedVariation: 0,
      terrainAffinity: {},
    })
    h.setTerrain('track')
    h.setTargetSpeed(20)
    for (let i = 0; i < 120; i++) h.update(1 / 60)
    expect(h.getState().isExhausted).toBe(true)
  })
})

describe('HorseGenerator', () => {
  it('keeps comparable affinity budget across horses', () => {
    const names = ['A', 'B', 'C', 'D']
    const field = generateHorses(names, { seed: 999 })
    const sums = field.map((h) =>
      Object.values(h.config.terrainAffinity as Record<string, number>).reduce((a, b) => a + b, 0),
    )
    for (let i = 1; i < sums.length; i++) {
      expect(sums[i]).toBeCloseTo(sums[0]!, 1)
    }
  })

  it('rankByTerrain orders by effective top speed', () => {
    const field = generateHorses(['X', 'Y'], { seed: 3 })
    const mud = rankByTerrain(field, 'mud')
    expect(mud[0]!.effectiveSpeeds.mud).toBeGreaterThanOrEqual(mud[1]!.effectiveSpeeds.mud)
  })
})
