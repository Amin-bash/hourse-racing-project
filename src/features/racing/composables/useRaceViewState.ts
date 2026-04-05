import { ref, computed, provide, watch, type Ref } from 'vue'
import { useStore } from 'vuex'
import type { RootState } from '@/store/index'
import { MAX_HORSE_SPEED_MPS } from '@/store/speedConstants'
import { TOTAL_POOL_HORSES, poolHorseLabel } from '@/domain/racing/constants'
import { terrainForRound } from '@/domain/racing/poolSchedule'
import { compareBroadcastLanes } from '@/domain/racing/pacing'
import { buildFinishTimes } from '@/domain/racing/broadcast'
import type { TrackedHorseCtx } from '@/types/racing'
import { clampPackPaceMps, speedColorFromPaceMps } from '@/features/racing/utils/paceDisplay'

export function useRaceViewState(selectedRoundIndex: Ref<number> = ref(-1)) {
  const store = useStore<RootState>()

  const trackedHorseId = ref(-1)
  const trackedAngle = ref('front')
  const currentHorseSpeedMult = ref(1.0)
  provide(
    'trackedHorseCtx',
    {
      trackedHorseId,
      trackedAngle,
      currentHorseSpeedMult,
    } satisfies TrackedHorseCtx,
  )

  const liveCameraMode = ref('leaders')

  const isRunning = computed(() => store.state.isRunning)
  const sequenceRunning = computed(() => store.state.racing.sequenceRunning)
  const autoCamOn = computed(() => sequenceRunning.value && isRunning.value)

  const currentSpeed = computed(() => store.state.currentSpeed)
  const horseX = computed(() => store.state.horseX)
  const numHorses = computed(() => store.state.numHorses)
  const trackLength = computed(() => store.state.trackLength)
  const horseProgress = computed(() => store.state.racing.horseProgress)
  const horseFinishTimes = computed(() => store.state.racing.horseFinishTimes)
  const currentRoundIndex = computed(() => store.state.racing.currentRoundIndex)

  const roundTerrain = computed(() => {
    const r = currentRoundIndex.value
    if (r < 0) return '—'
    return terrainForRound(r)
  })

  const broadcastRace = computed(
    () =>
      sequenceRunning.value &&
      horseProgress.value.length === numHorses.value &&
      horseFinishTimes.value.length === numHorses.value,
  )

  const leaderMeters = computed(() => {
    const TL = trackLength.value
    if (broadcastRace.value && horseProgress.value.length) {
      const m = Math.max(...horseProgress.value)
      return (m / 100) * TL
    }
    return (horseX.value / 100) * TL
  })

  const racingSchedule = computed(() => store.state.racing.schedule)
  const racingPool = computed(() => store.state.racing.pool)

  const focusLaneLabels = computed((): string[] | null => {
    const pool = racingPool.value
    const n = numHorses.value
    const sch = racingSchedule.value
    const r = currentRoundIndex.value
    const round = r >= 0 ? sch?.[r] : undefined
    if (round && round.participantIndices.length === n) {
      return round.participantIndices.map((pi) => pool[pi]?.name ?? poolHorseLabel(pi))
    }
    if (pool.length === n && n === TOTAL_POOL_HORSES) {
      return pool.map((h) => h.name)
    }
    return null
  })

  const buildLiveRows = () => {
    const sch = racingSchedule.value
    const r = currentRoundIndex.value
    const hp = horseProgress.value
    const pool = racingPool.value
    const round = sch?.[r]
    if (!round || hp.length !== round.participantIndices.length) return null
    const parts = round.participantIndices
    const ft = horseFinishTimes.value
    const rows = hp.map((progress, lane) => {
      const pi = parts[lane]!
      const p = pool[pi]
      return {
        lane,
        name: p?.name ?? poolHorseLabel(pi),
        color: p?.color ?? '#94a3b8',
        progress,
      }
    })
    if (ft.length === hp.length) {
      rows.sort((a, b) => compareBroadcastLanes(a.lane, b.lane, hp, ft))
    } else {
      rows.sort((a, b) => b.progress - a.progress)
    }
    return rows.map((row, i) => ({ ...row, rank: i + 1 }))
  }

  type LeaderboardRow = ReturnType<typeof buildLiveRows>
  const frozenLeaderboard = ref<NonNullable<LeaderboardRow>>([])

  const liveLeaderboard = computed(() => {
    const rIdx = selectedRoundIndex.value
    const cur = currentRoundIndex.value
    const resultsCount = store.state.racing.results.length

    if (rIdx >= 0 && rIdx < resultsCount && rIdx !== cur) {
      const sch = racingSchedule.value
      const pool = racingPool.value
      const round = sch?.[rIdx]
      const seed = store.state.racing.scheduleSeed

      if (round && pool.length) {
        const { finishTimes } = buildFinishTimes(round, pool, selectedRoundIndex.value === cur && sequenceRunning.value ? store.state.racing.scheduleSeed : seed)
        const parts = round.participantIndices
        
        const rows = parts.map((pi, lane) => {
          const p = pool[pi]
          return {
            lane,
            name: p?.name ?? poolHorseLabel(pi),
            color: p?.color ?? '#94a3b8',
            progress: 100,
          }
        })
        
        rows.sort((a, b) => finishTimes[a.lane] - finishTimes[b.lane])
        return rows.map((row, i) => ({ ...row, rank: i + 1 }))
      }
    }

    if (!sequenceRunning.value) {
      return frozenLeaderboard.value
    }
    if (!isRunning.value || !broadcastRace.value) {
      return frozenLeaderboard.value
    }
    const rows = buildLiveRows()
    if (rows && rows.length) {
      frozenLeaderboard.value = rows
      return rows
    }
    return frozenLeaderboard.value
  })

  watch(
    () => store.state.racing.schedule,
    (s) => { if (!s?.length) frozenLeaderboard.value = [] },
  )

  const displaySpeedMps = computed(() =>
    clampPackPaceMps(currentSpeed.value, MAX_HORSE_SPEED_MPS),
  )

  const speedColor = computed(() => speedColorFromPaceMps(displaySpeedMps.value))

  const cameraModes = [
    { id: 'leaders', label: '1–2', icon: '🥇', desc: 'Frame 1st & 2nd on track' },
    { id: 'free', label: 'Free', icon: '🎮', desc: 'Free camera (drag)' },
    { id: 'follow', label: 'Follow', icon: '🎥', desc: 'Chase the pack' },
    { id: 'side', label: 'Side', icon: '📐', desc: 'Side of track' },
    { id: 'rear', label: 'Rear', icon: '🔙', desc: 'Behind the field' },
    { id: 'jockey', label: 'Jockey', icon: '🏇', desc: 'Rider POV' },
    { id: 'overhead', label: 'Top', icon: '🛸', desc: "Bird's eye" },
    { id: 'grandstand', label: 'Stand', icon: '🏟️', desc: 'Grandstand' },
    { id: 'cinematic', label: 'Cinematic', icon: '🎬', desc: 'Sweeping orbit' },
    { id: 'static_start', label: 'Start', icon: '🏁', desc: 'Start gate' },
    { id: 'static_mid', label: 'Mid', icon: '📷', desc: 'Mid track' },
    { id: 'static_finish', label: 'Finish', icon: '🏆', desc: 'Finish line' },
    { id: 'static_top', label: 'Static top', icon: '🚁', desc: 'High top' },
  ] as const

  const trackAngles = [
    { id: 'left', label: 'Left Side' },
    { id: 'right', label: 'Right Side' },
    { id: 'front', label: 'Front' },
    { id: 'back', label: 'Back' },
    { id: 'top', label: 'Top' },
    { id: 'bottom', label: 'Ground' },
  ]

  return {
    liveCameraMode,
    trackedHorseId,
    trackedAngle,
    currentHorseSpeedMult,
    isRunning,
    sequenceRunning,
    currentRoundIndex,
    trackLength,
    roundTerrain,
    numHorses,
    leaderMeters,
    horseX,
    liveLeaderboard,
    displaySpeedMps,
    speedColor,
    focusLaneLabels,
    trackAngles,
    cameraModes,
    autoCamOn,
  }
}
