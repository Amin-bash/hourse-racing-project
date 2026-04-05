import type { HorseSpeedConfig, TerrainType, TerrainAffinity, HorseState } from '@/types/horse'
import { DEFAULT_TERRAIN_AFFINITY, DEFAULT_HORSE_SPEED_CONFIG } from '@/config/horse/horseModel'

export type { TerrainType, TerrainAffinity, HorseSpeedConfig, HorseState }

export class Horse {
  readonly name: string
  readonly maxSpeed: number
  readonly baseMaxSpeed: number
  readonly minSpeed: number
  readonly acceleration: number
  readonly deceleration: number
  readonly staminaMax: number
  readonly staminaDrainRate: number
  readonly staminaRecoveryRate: number
  readonly exhaustionThreshold: number
  readonly terrainAffinity: TerrainAffinity

  private _speed: number
  private _stamina: number
  private _terrain: TerrainType
  private _distance: number
  private _targetSpeed: number

  constructor(name: string, config: Partial<HorseSpeedConfig> = {}) {
    this.name = name

    const cfg: HorseSpeedConfig = { ...DEFAULT_HORSE_SPEED_CONFIG, ...config }

    const variation = (Math.random() * 2 - 1) * cfg.speedVariation
    this.baseMaxSpeed = cfg.maxSpeed
    this.maxSpeed = cfg.maxSpeed * (1 + variation)

    this.minSpeed = cfg.minSpeed
    this.acceleration = cfg.acceleration
    this.deceleration = cfg.deceleration
    this.staminaMax = cfg.staminaMax
    this.staminaDrainRate = cfg.staminaDrainRate
    this.staminaRecoveryRate = cfg.staminaRecoveryRate
    this.exhaustionThreshold = cfg.exhaustionThreshold

    this.terrainAffinity = {
      ...DEFAULT_TERRAIN_AFFINITY,
      ...cfg.terrainAffinity,
    }

    this._speed = cfg.minSpeed
    this._stamina = cfg.staminaMax
    this._terrain = 'track'
    this._distance = 0
    this._targetSpeed = cfg.minSpeed
  }

  setTargetSpeed(speed: number): void {
    const cap = this._effectiveMaxSpeed()
    this._targetSpeed = Math.max(this.minSpeed, Math.min(speed, cap))
  }

  setTerrain(terrain: TerrainType): void {
    this._terrain = terrain
  }

  update(dt: number): void {
    const exhausted = this._stamina <= this.exhaustionThreshold
    if (exhausted) {
      this._targetSpeed = this.minSpeed
    }

    if (this._speed < this._targetSpeed) {
      this._speed += this.acceleration * dt
      if (this._speed > this._targetSpeed) this._speed = this._targetSpeed
    } else if (this._speed > this._targetSpeed) {
      this._speed -= this.deceleration * dt
      if (this._speed < this._targetSpeed) this._speed = this._targetSpeed
    }

    this._speed = Math.max(this.minSpeed, Math.min(this._speed, this.maxSpeed))

    const isMoving = this._speed > this.minSpeed + 0.01
    if (isMoving) {
      const speedRatio =
        (this._speed - this.minSpeed) / (this.maxSpeed - this.minSpeed || 1)
      this._stamina -= this.staminaDrainRate * speedRatio * dt
    } else {
      this._stamina += this.staminaRecoveryRate * dt
    }
    this._stamina = Math.max(0, Math.min(this._stamina, this.staminaMax))

    this._distance += this._effectiveSpeed() * dt
  }

  getState(): HorseState {
    return {
      speed: this._effectiveSpeed(),
      rawSpeed: this._speed,
      stamina: this._stamina,
      isExhausted: this._stamina <= this.exhaustionThreshold,
      terrain: this._terrain,
      distanceTravelled: this._distance,
    }
  }

  private _terrainMultiplier(): number {
    return this.terrainAffinity[this._terrain]
  }

  private _effectiveMaxSpeed(): number {
    return this.maxSpeed * this._terrainMultiplier()
  }

  private _effectiveSpeed(): number {
    return this._speed * this._terrainMultiplier()
  }
}

export function createHorse(name: string, config: Partial<HorseSpeedConfig> = {}): Horse {
  return new Horse(name, config)
}
