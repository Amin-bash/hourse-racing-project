import type { AnimationMixer, Group } from 'three'
import {
  SPEED_MULT_MIN,
  SPEED_MULT_SPREAD,
  COAST_ANIM_SPEED_MIN,
  COAST_SPEED_FACTOR,
  COAST_DECEL_PER_SEC,
  COAST_MIXER_CUTOFF,
  COAST_MIXER_SCALE,
  LANE_FINISHED_MIXER_SCALE,
  LANE_FINISHED_LERP_RATE,
  COAST_POSITION_LERP_RATE,
  WOBBLE_RATE,
  WOBBLE_AMPLITUDE,
  WOBBLE_LANE_PHASE,
  RUNNING_MIXER_SCALE,
  RUNNING_MIXER_BIAS,
  MIXER_EFFECTIVE_MIN,
  INDEPENDENT_PROGRESS_LERP_RATE,
  DUST_SPEED_THRESHOLD,
  DUST_PROB_COAST,
  DUST_PROB_RUN,
} from '@/config/horse/racingHorse'

export default class RacingHorse {
  root: Group
  mixer: AnimationMixer | null
  lane: number
  offsetX: number
  offsetZ: number
  speedMult: number
  private _coasting: boolean
  private _coastSpeed: number
  private _raceEnded: boolean
  private _lastAnimSpeed: number
  private _wobbleT: number

  constructor(root: Group, mixer: AnimationMixer | null, index: number, laneZ: number) {
    this.root = root
    this.mixer = mixer
    this.lane = index
    this.offsetX = 0
    this.offsetZ = laneZ
    this.speedMult = SPEED_MULT_MIN + Math.random() * SPEED_MULT_SPREAD
    this._coasting = false
    this._coastSpeed = 0
    this._raceEnded = false
    this._lastAnimSpeed = 10
    this._wobbleT = Math.random() * Math.PI * 2
  }

  setSpeedMultiplier(value: number) {
    this.speedMult = value
  }

  startCoast(animSpeedHint?: number) {
    if (this._raceEnded) return
    this._raceEnded = true
    this._coasting = true
    const base = animSpeedHint ?? this._lastAnimSpeed
    this._coastSpeed = Math.max(COAST_ANIM_SPEED_MIN, base * this.speedMult * COAST_SPEED_FACTOR)
  }

  resetRaceEndState() {
    this._coasting = false
    this._raceEnded = false
    this._coastSpeed = 0
  }

  getLastAnimSpeed() {
    return this._lastAnimSpeed
  }

  update(
    delta: number,
    animSpeed: number,
    worldX: number,
    isRunning: boolean,
    opts?: { independentLaneProgress?: boolean; laneFinished?: boolean },
  ): boolean {
    const independent = opts?.independentLaneProgress ?? false
    const laneFinished = opts?.laneFinished ?? false

    if (laneFinished && !this._coasting) {
      if (this.mixer) {
        this.mixer.update(delta * LANE_FINISHED_MIXER_SCALE)
      }
      const targetX = worldX + this.offsetX
      const k = 1 - Math.exp(-delta * LANE_FINISHED_LERP_RATE)
      this.root.position.x += (targetX - this.root.position.x) * k
      this.root.position.z = this.offsetZ
      return false
    }

    if (this._coasting) {
      this._coastSpeed = Math.max(0, this._coastSpeed - delta * COAST_DECEL_PER_SEC)
      this.offsetX += this._coastSpeed * delta
      if (this._coastSpeed <= 0.001) this._coasting = false

      if (this.mixer && this._coastSpeed > COAST_MIXER_CUTOFF) {
        const mixerSpeed = this._coastSpeed * COAST_MIXER_SCALE
        this.mixer.update(delta * mixerSpeed)
      }
      const targetX = worldX + this.offsetX
      const ck = 1 - Math.exp(-delta * COAST_POSITION_LERP_RATE)
      this.root.position.x += (targetX - this.root.position.x) * ck
      this.root.position.z = this.offsetZ
      return this._coastSpeed > DUST_SPEED_THRESHOLD && Math.random() < delta * this._coastSpeed * DUST_PROB_COAST
    }

    if (isRunning) {
      if (!independent) {
        this.offsetX += animSpeed * (this.speedMult - 1) * delta
      } else {
        this._wobbleT += delta * WOBBLE_RATE
        const wobble = Math.sin(this._wobbleT + this.lane * WOBBLE_LANE_PHASE) * WOBBLE_AMPLITUDE
        this.offsetX = wobble
      }
    }

    if (this.mixer) {
      const effectiveSpeed = isRunning ? animSpeed * this.speedMult : 0
      if (effectiveSpeed > MIXER_EFFECTIVE_MIN) {
        this._lastAnimSpeed = effectiveSpeed
        const mixerSpeed = effectiveSpeed * RUNNING_MIXER_SCALE + RUNNING_MIXER_BIAS
        this.mixer.update(delta * mixerSpeed)
      }
    }

    const targetX = worldX + this.offsetX
    if (independent && isRunning) {
      const k = 1 - Math.exp(-delta * INDEPENDENT_PROGRESS_LERP_RATE)
      this.root.position.x += (targetX - this.root.position.x) * k
    } else {
      this.root.position.x = targetX
    }
    this.root.position.z = this.offsetZ

    return isRunning && animSpeed > DUST_SPEED_THRESHOLD && Math.random() < delta * animSpeed * DUST_PROB_RUN
  }
}
