import type { HorseSpeedConfig, TerrainAffinity, TerrainType } from '@/types/horse'
import type { GeneratedHorse, GeneratorOptions, HorseArchetype } from '@/types/horse'
import {
  HORSE_ARCHETYPE_PROFILES,
  GENERATOR_TERRAINS,
  GENERATOR_BASELINE_AFFINITY,
  GENERATOR_AFFINITY_BUDGET,
  type ArchetypeProfile,
} from '@/config/horse/horseGenerator'

export type { HorseArchetype, GeneratedHorse, GeneratorOptions }

function makePRNG(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s += 0x6d2b79f5
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
  }
}

export function generateHorses(names: string[], options: GeneratorOptions = {}): GeneratedHorse[] {
  if (names.length === 0) return []

  const baseMaxSpeed = options.baseMaxSpeed ?? 18
  const specialtyBonus = options.specialtyStrength ?? 0.22
  const affinityNoise = options.affinityNoise ?? 0.04
  const speedVariation = options.speedVariation ?? 0.06
  const seed = options.seed ?? Date.now()

  const rng = makePRNG(seed)
  const baselineAvgAffinity = GENERATOR_AFFINITY_BUDGET / GENERATOR_TERRAINS.length
  const results: GeneratedHorse[] = []

  for (let i = 0; i < names.length; i++) {
    const specialty: TerrainType = options.randomSpecialty
      ? GENERATOR_TERRAINS[Math.floor(rng() * GENERATOR_TERRAINS.length)]!
      : GENERATOR_TERRAINS[i % GENERATOR_TERRAINS.length]!

    const archetype: ArchetypeProfile = options.randomArchetype
      ? HORSE_ARCHETYPE_PROFILES[Math.floor(rng() * HORSE_ARCHETYPE_PROFILES.length)]!
      : HORSE_ARCHETYPE_PROFILES[i % HORSE_ARCHETYPE_PROFILES.length]!

    const rawAffinity = { ...GENERATOR_BASELINE_AFFINITY } as Record<TerrainType, number>

    const penaltyPerOther = specialtyBonus / (GENERATOR_TERRAINS.length - 1)
    for (const t of GENERATOR_TERRAINS) {
      if (t === specialty) {
        rawAffinity[t] += specialtyBonus
      } else {
        rawAffinity[t] -= penaltyPerOther
      }
    }

    let noiseRemainder = 0
    for (let ti = 0; ti < GENERATOR_TERRAINS.length - 1; ti++) {
      const t = GENERATOR_TERRAINS[ti]!
      const noise = (rng() * 2 - 1) * affinityNoise
      rawAffinity[t] += noise
      noiseRemainder -= noise
    }
    rawAffinity[GENERATOR_TERRAINS[GENERATOR_TERRAINS.length - 1]!] += noiseRemainder

    for (const t of GENERATOR_TERRAINS) {
      rawAffinity[t] = Math.max(0.4, Math.min(1.15, rawAffinity[t]))
    }

    const currentSum = GENERATOR_TERRAINS.reduce((s, t) => s + rawAffinity[t], 0)
    const scale = GENERATOR_AFFINITY_BUDGET / currentSum
    for (const t of GENERATOR_TERRAINS) {
      rawAffinity[t] = Math.round(rawAffinity[t] * scale * 1000) / 1000
    }

    const terrainAffinity = rawAffinity as TerrainAffinity

    const myAvgAffinity =
      GENERATOR_TERRAINS.reduce((s, t) => s + terrainAffinity[t], 0) / GENERATOR_TERRAINS.length

    const normalisedMaxSpeed = (baseMaxSpeed * baselineAvgAffinity) / myAvgAffinity

    const finalMaxSpeed = Math.round(normalisedMaxSpeed * archetype.speedFactor * 10) / 10

    const staminaMax = Math.round(100 * archetype.staminaFactor)
    const staminaDrainRate = Math.round(8 * archetype.drainFactor * 10) / 10
    const staminaRecoveryRate = 5
    const exhaustionThreshold = Math.max(10, Math.round(staminaMax * 0.15))

    const acceleration = Math.round(4 * archetype.accelFactor * 10) / 10
    const deceleration = 6

    const config: HorseSpeedConfig = {
      maxSpeed: finalMaxSpeed,
      minSpeed: 0,
      acceleration,
      deceleration,
      staminaMax,
      staminaDrainRate,
      staminaRecoveryRate,
      exhaustionThreshold,
      speedVariation,
      terrainAffinity,
    }

    const effectiveSpeeds = {} as Record<TerrainType, number>
    for (const t of GENERATOR_TERRAINS) {
      effectiveSpeeds[t] = Math.round(finalMaxSpeed * terrainAffinity[t] * 10) / 10
    }

    results.push({
      name: names[i]!,
      index: i,
      specialty,
      archetype: archetype.label,
      config,
      effectiveSpeeds,
    })
  }

  return results
}

export function rankByTerrain(
  horses: GeneratedHorse[],
  terrain: TerrainType,
): GeneratedHorse[] {
  return [...horses].sort((a, b) => b.effectiveSpeeds[terrain] - a.effectiveSpeeds[terrain])
}

export function predictWinner(horses: GeneratedHorse[], terrain: TerrainType): GeneratedHorse {
  return rankByTerrain(horses, terrain)[0]!
}
