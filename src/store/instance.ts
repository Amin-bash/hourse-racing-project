import { createStore } from 'vuex'
import type { PoolHorse, ScheduleRound } from '@/types/racing'
import { ROUND_COUNT, HORSES_PER_ROUND } from '@/domain/racing/constants'
import {
  createHorsePool,
  buildRaceSchedule,
  formatRoundResult,
  terrainForRound,
} from '@/domain/racing/poolSchedule'
import { createHorse, type Horse, type HorseState } from '@/domain/horse/Horse'
import {
  buildFinishTimes,
  buildBroadcastTimeline,
  broadcastBaseSpeed,
  nominalRaceSpeedMps,
} from '@/domain/racing/broadcast'
import { buildPaceProfiles, pacePosition, type PaceProfileId } from '@/domain/racing/pacing'
import { BROADCAST_FINISH_PROGRESS } from '@/config/racing/racePacing'
import { SPEED_CHANGE_TYPES, MAX_HORSE_SPEED_MPS, type SpeedChangeType } from './speedConstants'
import type {
  RootState,
  TimelineEvent,
  NextEventForm,
  RacingState,
} from './storeTypes'
import { createTimelineEvent, normalizeTimelineEvent } from './timeline'
import { StoreMutation, StoreAction } from './storeEnums'

const MAX_TIMELINE_EVENTS = 20

let activeBroadcastHorses: Horse[] | null = null

const initialRacing = (): RacingState => ({
  pool: [],
  schedule: null,
  scheduleSeed: 0,
  results: [],
  sequenceRunning: false,
  currentRoundIndex: -1,
  activeRoundColors: null,
  raceClock: 0,
  horseFinishTimes: [],
  horseProgress: [],
  horsePaceProfiles: [],
  winnerLane: 0,
  horseSimStates: [],
})

export default createStore<RootState>({
  state: () => ({
    horseX: 0,
    currentSpeed: 15,
    targetSpeed: 15,
    baseSpeed: 15,
    changeType: SPEED_CHANGE_TYPES.LINEAR,
    transitionRate: 2,
    isTransitioning: false,
    isRunning: false,
    simulationTime: 0,
    wallElapsedSec: 0,
    wallClockEpochMs: null,
    wallClockAccumSec: 0,
    gaitPhase: 0,
    numHorses: 20,
    trackLength: 1000,
    timeline: [],
    nextEventForm: {
      triggerAt: 10,
      targetSpeed: 16,
      changeType: SPEED_CHANGE_TYPES.LINEAR,
      rate: 3,
      label: '',
    },
    racing: initialRacing(),
  }),

  getters: {
    speedPercent: (state) =>
      Math.min(100, (state.currentSpeed / MAX_HORSE_SPEED_MPS) * 100),
    nominalSpeedMps: (state) =>
      state.trackLength > 0 ? nominalRaceSpeedMps(state.trackLength) : 15,
    pendingEvents: (state) =>
      state.timeline.filter((e) => !e.triggered).sort((a, b) => a.triggerAt - b.triggerAt),
    triggeredEvents: (state) =>
      state.timeline.filter((e) => e.triggered).sort((a, b) => b.triggerAt - a.triggerAt),
    nextEvent: (_state, getters) => getters.pendingEvents[0] ?? null,
    gaitFrequency: (state) =>
      0.5 + (Math.min(state.currentSpeed, MAX_HORSE_SPEED_MPS) / MAX_HORSE_SPEED_MPS) * 3.5,
  },

  mutations: {
    [StoreMutation.SetRunning](state, val: boolean) {
      const now = performance.now()
      if (state.isRunning && !val) {
        if (state.wallClockEpochMs != null) {
          state.wallClockAccumSec += (now - state.wallClockEpochMs) / 1000
          state.wallClockEpochMs = null
        }
        state.wallElapsedSec = state.wallClockAccumSec
      } else if (!state.isRunning && val) {
        state.wallClockEpochMs = now
      }
      state.isRunning = val
    },
    [StoreMutation.SetHorseX](state, x: number) {
      state.horseX = x
    },
    [StoreMutation.SetCurrentSpeed](state, speed: number) {
      if (!Number.isFinite(speed)) return
      if (speed <= 0) state.currentSpeed = 0
      else state.currentSpeed = Math.max(0.5, Math.min(MAX_HORSE_SPEED_MPS, speed))
    },
    [StoreMutation.SetTargetSpeed](state, speed: number) {
      if (!Number.isFinite(speed)) return
      if (speed <= 0) state.targetSpeed = 0
      else state.targetSpeed = Math.max(0.5, Math.min(MAX_HORSE_SPEED_MPS, speed))
    },
    [StoreMutation.SetChangeType](state, type: SpeedChangeType) {
      state.changeType = type
    },
    [StoreMutation.SetTransitionRate](state, rate: number) {
      state.transitionRate = rate
    },
    [StoreMutation.SetIsTransitioning](state, val: boolean) {
      state.isTransitioning = val
    },
    [StoreMutation.SetSimulationTime](state, t: number) {
      state.simulationTime = t
    },
    [StoreMutation.SetWallElapsed](state, t: number) {
      state.wallElapsedSec = t
    },
    [StoreMutation.SetGaitPhase](state, phase: number) {
      state.gaitPhase = phase
    },
    [StoreMutation.AddTimelineEvent](state, event: TimelineEvent) {
      if (state.timeline.length < MAX_TIMELINE_EVENTS) {
        state.timeline.push(normalizeTimelineEvent(event))
      }
    },
    [StoreMutation.RemoveTimelineEvent](state, id: number) {
      state.timeline = state.timeline.filter((e) => e.id !== id)
    },
    [StoreMutation.SetTimeline](state, events: TimelineEvent[]) {
      state.timeline = events.map((e) => normalizeTimelineEvent({ ...e, triggered: false }))
    },
    [StoreMutation.MarkEventTriggered](state, id: number) {
      const ev = state.timeline.find((e) => e.id === id)
      if (ev) ev.triggered = true
    },
    [StoreMutation.ResetTimelineTriggers](state) {
      state.timeline = state.timeline.map((e) => {
        const n = normalizeTimelineEvent(e)
        n.triggered = false
        return n
      })
    },
    [StoreMutation.ResetHorse](state) {
      state.horseX = 0
      const b = Math.min(MAX_HORSE_SPEED_MPS, Math.max(0.5, state.baseSpeed))
      state.currentSpeed = b
      state.targetSpeed = b
      state.simulationTime = 0
      state.wallElapsedSec = 0
      state.wallClockEpochMs = null
      state.wallClockAccumSec = 0
      state.gaitPhase = 0
      state.isTransitioning = false
      state.isRunning = false
    },
    [StoreMutation.UpdateNextEventForm](state, patch: Partial<NextEventForm>) {
      Object.assign(state.nextEventForm, patch)
    },
    [StoreMutation.SetBaseSpeed](state, speed: number) {
      const s = Math.max(0.5, Math.min(MAX_HORSE_SPEED_MPS, Number(speed)))
      state.baseSpeed = s
      state.currentSpeed = s
      state.targetSpeed = s
    },
    [StoreMutation.SetNumHorses](state, n: number) {
      state.numHorses = Math.max(2, Math.min(30, Number(n)))
    },
    [StoreMutation.SetTrackLength](state, l: number) {
      state.trackLength = Math.max(100, Math.min(3000, Number(l)))
    },

    [StoreMutation.RacingReset](state) {
      state.racing = initialRacing()
    },
    [StoreMutation.RacingSetPool](state, pool: PoolHorse[]) {
      state.racing.pool = pool
    },
    [StoreMutation.RacingSetSchedule](state, payload: { schedule: ScheduleRound[]; seed: number }) {
      state.racing.schedule = payload.schedule
      state.racing.scheduleSeed = payload.seed
    },
    [StoreMutation.RacingClearResults](state) {
      state.racing.results = []
    },
    [StoreMutation.RacingAppendResult](state, line: string) {
      state.racing.results.push(line)
    },
    [StoreMutation.RacingSetSequenceRunning](state, v: boolean) {
      state.racing.sequenceRunning = v
    },
    [StoreMutation.RacingSetCurrentRound](state, idx: number) {
      state.racing.currentRoundIndex = idx
    },
    [StoreMutation.RacingSetActiveColors](state, colors: string[] | null) {
      state.racing.activeRoundColors = colors
    },
    [StoreMutation.RacingSequenceDone](state) {
      state.racing.sequenceRunning = false
      state.racing.currentRoundIndex = -1
      state.racing.activeRoundColors = null
      state.racing.raceClock = 0
      state.racing.horseFinishTimes = []
      state.racing.horseProgress = []
      state.racing.horsePaceProfiles = []
      state.racing.horseSimStates = []
    },
    [StoreMutation.RacingInitRoundSim](
      state,
      payload: {
        finishTimes: number[]
        winnerLane: number
        paceProfiles: PaceProfileId[]
      },
    ) {
      state.racing.horseFinishTimes = payload.finishTimes
      state.racing.winnerLane = payload.winnerLane
      state.racing.raceClock = 0
      state.racing.horseProgress = payload.finishTimes.map(() => 0)
      state.racing.horsePaceProfiles = payload.paceProfiles
      state.racing.horseSimStates = []
    },
    [StoreMutation.RacingClearRaceSim](state) {
      state.racing.raceClock = 0
      state.racing.horseFinishTimes = []
      state.racing.horseProgress = []
      state.racing.horsePaceProfiles = []
      state.racing.horseSimStates = []
    },
    [StoreMutation.RacingSetHorseSimStates](state, snapshots: HorseState[]) {
      state.racing.horseSimStates = snapshots
    },
    [StoreMutation.RacingSyncFrame](
      state,
      payload: { raceClock: number; horseProgress: number[]; horseX: number },
    ) {
      state.racing.raceClock = payload.raceClock
      state.racing.horseProgress = payload.horseProgress
      state.horseX = payload.horseX
    },
  },

  actions: {
    [StoreAction.GenerateRacingSchedule]({ commit, state }, seed?: number) {
      if (state.racing.sequenceRunning) {
        commit(StoreMutation.SetRunning, false)
        commit(StoreMutation.RacingSetSequenceRunning, false)
      }
      activeBroadcastHorses = null
      const s = seed ?? Date.now()
      const pool = createHorsePool(s)
      const schedule = buildRaceSchedule(pool, s + 1)
      commit(StoreMutation.RacingSetPool, pool)
      commit(StoreMutation.RacingSetSchedule, { schedule, seed: s })
      commit(StoreMutation.RacingClearResults)
      commit(StoreMutation.RacingSetCurrentRound, -1)
      commit(StoreMutation.RacingSetActiveColors, null)
      commit(StoreMutation.SetTimeline, [])
      commit(StoreMutation.RacingClearRaceSim)
    },

    [StoreAction.StartRacingSequence]({ commit, state, dispatch }) {
      if (!state.racing.schedule?.length) return
      commit(StoreMutation.RacingSetSequenceRunning, true)
      commit(StoreMutation.RacingSetCurrentRound, 0)
      commit(StoreMutation.RacingClearResults)
      dispatch(StoreAction.RacingBeginCurrentRound)
    },

    [StoreAction.RacingBeginCurrentRound]({ commit, state, dispatch }) {
      const sch = state.racing.schedule
      const r = state.racing.currentRoundIndex
      if (!sch || r < 0 || r >= ROUND_COUNT) return
      const round = sch[r]
      const colors = round.participantIndices.map((i) => state.racing.pool[i].color)
      const seed = state.racing.scheduleSeed
      const { finishTimes, winnerLane } = buildFinishTimes(round, state.racing.pool, seed)
      const timeline = buildBroadcastTimeline(round, seed)
      const paceProfiles = buildPaceProfiles(seed + r * 31 + 4049, HORSES_PER_ROUND, winnerLane)
      const baseSpd = broadcastBaseSpeed(round.distanceMeters)

      commit(StoreMutation.SetTrackLength, round.distanceMeters)
      commit(StoreMutation.SetNumHorses, HORSES_PER_ROUND)
      commit(StoreMutation.RacingSetActiveColors, colors)
      commit(StoreMutation.SetTimeline, timeline)
      commit(StoreMutation.SetBaseSpeed, baseSpd)
      commit(StoreMutation.RacingInitRoundSim, { finishTimes, winnerLane, paceProfiles })

      const terr = terrainForRound(round.roundIndex)
      activeBroadcastHorses = round.participantIndices.map((pi) => {
        const p = state.racing.pool[pi]!
        const h = createHorse(p.name, p.speedConfig)
        h.setTerrain(terr)
        h.setTargetSpeed(Math.min(MAX_HORSE_SPEED_MPS, baseSpd))
        return h
      })

      commit(StoreMutation.ResetHorse)
      dispatch(StoreAction.StartSimulation)
    },

    [StoreAction.RacingAdvance]({ commit, state, dispatch }) {
      if (!state.racing.sequenceRunning || !state.racing.schedule) return
      const r = state.racing.currentRoundIndex
      if (r < 0 || r >= ROUND_COUNT) return
      const line = formatRoundResult(
        state.racing.schedule[r],
        state.racing.pool,
        state.racing.horseFinishTimes,
      )
      commit(StoreMutation.RacingAppendResult, line)
      if (r + 1 >= ROUND_COUNT) {
        activeBroadcastHorses = null
        commit(StoreMutation.RacingSequenceDone)
        return
      }
      commit(StoreMutation.RacingSetCurrentRound, r + 1)
      window.setTimeout(() => dispatch(StoreAction.RacingBeginCurrentRound), 700)
    },

    [StoreAction.StartSimulation]({ commit, state }) {
      commit(StoreMutation.SetRunning, true)
      commit(StoreMutation.ResetTimelineTriggers)
      commit(StoreMutation.SetCurrentSpeed, state.baseSpeed)
      commit(StoreMutation.SetTargetSpeed, state.baseSpeed)
    },

    [StoreAction.StopSimulation]({ commit }) {
      commit(StoreMutation.SetRunning, false)
    },

    [StoreAction.ResetSimulation]({ commit }) {
      commit(StoreMutation.ResetHorse)
      commit(StoreMutation.ResetTimelineTriggers)
    },

    [StoreAction.Tick](
      { commit, state, getters, dispatch },
      payload: number | { simDelta: number; wallDelta?: number },
    ) {
      if (!state.isRunning) return

      const simDelta =
        typeof payload === 'number'
          ? payload
          : Math.max(0, Number((payload as { simDelta?: number }).simDelta) || 0)

      const prevSim = state.simulationTime
      const newSim = prevSim + simDelta
      const now = performance.now()
      const newWall =
        state.wallClockAccumSec +
        (state.wallClockEpochMs != null ? (now - state.wallClockEpochMs) / 1000 : 0)

      const toTrigger = getters.pendingEvents.filter((e: TimelineEvent) => e.triggerAt <= newSim)
      for (const ev of toTrigger) {
        commit(StoreMutation.MarkEventTriggered, ev.id)
        commit(StoreMutation.SetTargetSpeed, Math.min(MAX_HORSE_SPEED_MPS, ev.targetSpeed))
        commit(StoreMutation.SetChangeType, ev.changeType)
        commit(StoreMutation.SetTransitionRate, ev.rate)
        commit(StoreMutation.SetIsTransitioning, true)
      }

      let newSpeed = state.currentSpeed
      const diff = state.targetSpeed - state.currentSpeed
      const absDiff = Math.abs(diff)

      if (absDiff > 0.05) {
        const rate = state.transitionRate
        switch (state.changeType) {
          case SPEED_CHANGE_TYPES.SUDDEN:
            newSpeed = state.targetSpeed
            break
          case SPEED_CHANGE_TYPES.EXPONENTIAL:
            newSpeed =
              state.currentSpeed +
              diff * Math.min(1, rate * 0.15 * simDelta * (1 + absDiff * 0.3))
            break
          case SPEED_CHANGE_TYPES.EASE_IN: {
            const progress = 1 - absDiff / Math.max(absDiff, 0.1)
            const eased = progress * progress
            newSpeed =
              state.currentSpeed +
              diff * Math.min(1, rate * 0.08 * simDelta * (0.2 + eased * 1.8))
            break
          }
          case SPEED_CHANGE_TYPES.EASE_OUT: {
            const factor = Math.min(1, absDiff / 5)
            newSpeed =
              state.currentSpeed +
              diff * Math.min(1, rate * 0.15 * simDelta * (0.3 + factor * 1.7))
            break
          }
          case SPEED_CHANGE_TYPES.LINEAR:
          default:
            newSpeed =
              state.currentSpeed + Math.sign(diff) * Math.min(absDiff, rate * 1.5 * simDelta)
        }
        commit(StoreMutation.SetIsTransitioning, true)
      } else {
        newSpeed = state.targetSpeed
        commit(StoreMutation.SetIsTransitioning, false)
      }

      if (!Number.isFinite(newSpeed)) newSpeed = state.currentSpeed
      if (newSpeed > 0) newSpeed = Math.min(MAX_HORSE_SPEED_MPS, newSpeed)
      commit(StoreMutation.SetCurrentSpeed, newSpeed)

      const broadcast =
        state.racing.sequenceRunning &&
        state.racing.horseFinishTimes.length === HORSES_PER_ROUND &&
        state.racing.horseFinishTimes.length === state.numHorses

      if (broadcast) {
        const ft = state.racing.horseFinishTimes
        const profiles = state.racing.horsePaceProfiles
        const raceT = newSim
        const progress = ft.map((T, i) => {
          if (T <= 0) return 100
          const u = Math.min(1, raceT / T)
          const prof = profiles[i] ?? 'steady'
          const frac = pacePosition(u, prof)
          return Math.min(100, 100 * frac)
        })

        const brRound = state.racing.schedule?.[state.racing.currentRoundIndex]
        if (
          brRound &&
          activeBroadcastHorses &&
          activeBroadcastHorses.length === brRound.participantIndices.length
        ) {
          const terr = terrainForRound(brRound.roundIndex)
          let effSum = 0
          for (const pi of brRound.participantIndices) {
            effSum += state.racing.pool[pi]!.effectiveSpeeds[terr]
          }
          const effMean = effSum / brRound.participantIndices.length
          for (let i = 0; i < activeBroadcastHorses.length; i++) {
            const pi = brRound.participantIndices[i]!
            const p = state.racing.pool[pi]!
            const h = activeBroadcastHorses[i]!
            h.setTerrain(terr)
            const scale = effMean > 0 ? p.effectiveSpeeds[terr] / effMean : 1
            h.setTargetSpeed(Math.min(MAX_HORSE_SPEED_MPS, Math.max(0, newSpeed * scale)))
            h.update(simDelta)
          }
          commit(
            StoreMutation.RacingSetHorseSimStates,
            activeBroadcastHorses.map((horse) => horse.getState()),
          )
        }

        const leaderX = Math.max(...progress)
        const allFinished = progress.every((p) => p >= BROADCAST_FINISH_PROGRESS)

        commit(StoreMutation.RacingSyncFrame, {
          raceClock: raceT,
          horseProgress: progress,
          horseX: leaderX,
        })

        const freq = getters.gaitFrequency as number
        const newPhase = (state.gaitPhase + freq * simDelta) % 1
        commit(StoreMutation.SetGaitPhase, newPhase)
        commit(StoreMutation.SetSimulationTime, newSim)
        commit(StoreMutation.SetWallElapsed, newWall)

        if (allFinished) {
          commit(StoreMutation.SetRunning, false)
          commit(StoreMutation.SetCurrentSpeed, 0)
          commit(StoreMutation.SetTargetSpeed, 0)
          commit(StoreMutation.SetIsTransitioning, false)
          dispatch(StoreAction.RacingAdvance)
        }
        return
      }

      const percentPerSecond = (newSpeed / state.trackLength) * 100
      let newX = state.horseX + percentPerSecond * simDelta

      if (newX >= 100) {
        newX = 100
        commit(StoreMutation.SetHorseX, newX)
        commit(StoreMutation.SetRunning, false)
        commit(StoreMutation.SetCurrentSpeed, 0)
        commit(StoreMutation.SetTargetSpeed, 0)
        commit(StoreMutation.SetIsTransitioning, false)
        commit(StoreMutation.SetSimulationTime, newSim)
        commit(StoreMutation.SetWallElapsed, newWall)
        if (state.racing.sequenceRunning) {
          dispatch(StoreAction.RacingAdvance)
        }
        return
      }

      commit(StoreMutation.SetHorseX, newX)

      const freq = getters.gaitFrequency as number
      const newPhase = (state.gaitPhase + freq * simDelta) % 1
      commit(StoreMutation.SetGaitPhase, newPhase)

      commit(StoreMutation.SetSimulationTime, newSim)
      commit(StoreMutation.SetWallElapsed, newWall)
    },

    [StoreAction.AddTimelineEvent]({ commit, state }) {
      const form = state.nextEventForm
      const event = createTimelineEvent({
        triggerAt: Number(form.triggerAt),
        targetSpeed: Math.min(MAX_HORSE_SPEED_MPS, Number(form.targetSpeed)),
        changeType: form.changeType,
        rate: Number(form.rate),
        label: form.label || `→ ${form.targetSpeed} spd`,
      })
      commit(StoreMutation.AddTimelineEvent, event)
    },
  },
})
