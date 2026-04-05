import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import store from '@/store/index'
import { ROUND_COUNT } from '@/domain/racing/constants'
import { StoreMutation, StoreAction } from '@/store/storeEnums'

describe('Vuex racing flow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    store.commit(StoreMutation.RacingReset)
    store.commit(StoreMutation.SetRunning, false)
    store.commit(StoreMutation.ResetHorse)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('generateRacingSchedule populates pool and schedule', () => {
    store.dispatch(StoreAction.GenerateRacingSchedule, 1001)
    expect(store.state.racing.pool).toHaveLength(20)
    expect(store.state.racing.schedule).toHaveLength(ROUND_COUNT)
    expect(store.state.racing.results).toHaveLength(0)
  })

  it('startRacingSequence appends one result per finished round', async () => {
    store.dispatch('generateRacingSchedule', 2002)
    store.dispatch('startRacingSequence')
    expect(store.state.isRunning).toBe(true)
    expect(store.state.numHorses).toBe(10)

    for (let i = 0; i < ROUND_COUNT; i++) {
      let guard = 0
      while (store.state.isRunning && guard++ < 50_000) {
        store.dispatch(StoreAction.Tick, 0.5)
      }
      expect(store.state.racing.results).toHaveLength(i + 1)
      if (i < ROUND_COUNT - 1) {
        await vi.advanceTimersByTimeAsync(800)
        expect(store.state.isRunning).toBe(true)
      }
    }

    expect(store.state.racing.sequenceRunning).toBe(false)
    expect(store.state.racing.results).toHaveLength(ROUND_COUNT)
  })
})
