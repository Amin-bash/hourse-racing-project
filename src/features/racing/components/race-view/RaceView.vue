<template>
  <div class="race-view">
    <div class="race-view-main">
      <div class="race-view-track">
        <HorseAnimation v-model:camera-mode-model="liveCameraMode" />
      </div>
      <aside class="race-view-hud" aria-label="Race data and controls">
        <RoundTimerHud
          v-if="sequenceRunning && currentRoundIndex >= 0"
          :round-number="currentRoundIndex + 1"
          :elapsed-time="elapsedTime"
        />

        <TrackingPanel
          :num-horses="numHorses"
          :lane-labels="focusLaneLabels"
          :current-speed="displaySpeedMps"
          :speed-color="speedColor"
          :track-angles="trackAngles"
          v-model="trackedHorseId"
          v-model:trackedAngle="trackedAngle"
          v-model:currentHorseSpeedMult="currentHorseSpeedMult"
        />

        <RaceCameraPanel
          v-model="liveCameraMode"
          :auto-cam-on="autoCamOn"
          :camera-modes="cameraModes"
        />
      </aside>
    </div>

    <div class="race-view-bottom">
      <RaceLiveLeaderboard :rows="liveLeaderboard" />
      <RoundsPanel @update:model-value="selectedRoundIndex = $event" />
    </div>
  </div>
</template>

<script setup lang="ts">
import HorseAnimation from './HorseAnimation.vue'
import RoundTimerHud from '../molecules/RoundTimerHud.vue'
import TrackingPanel from '../molecules/TrackingPanel.vue'
import RaceCameraPanel from '../molecules/RaceCameraPanel.vue'
import RaceLiveLeaderboard from '../molecules/RaceLiveLeaderboard.vue'
import RoundsPanel from '../panels/RoundsPanel.vue'
import { useRaceViewState } from '../../composables/useRaceViewState'
import { useAutoCameraRotation } from '../../composables/useAutoCamera'
import { formatElapsedSinceStart } from '@/features/racing/utils/elapsedTime'
import { ref, watch } from 'vue'

const selectedRoundIndex = ref(-1)

const {
  liveCameraMode,
  trackedHorseId,
  trackedAngle,
  currentHorseSpeedMult,
  isRunning,
  sequenceRunning,
  currentRoundIndex,
  liveLeaderboard,
  displaySpeedMps,
  speedColor,
  focusLaneLabels,
  trackAngles,
  cameraModes,
  autoCamOn,
  numHorses,
} = useRaceViewState(selectedRoundIndex)

useAutoCameraRotation(liveCameraMode, autoCamOn)

const elapsedTime = ref('0:00')
let timerInterval: ReturnType<typeof setInterval> | null = null
let startTs = 0
let frozenElapsedMs = 0

function tickElapsedHud() {
  if (!isRunning.value) return
  elapsedTime.value = formatElapsedSinceStart(startTs)
}

function startElapsedHudInterval() {
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(tickElapsedHud, 500)
}

watch(currentRoundIndex, () => {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
  frozenElapsedMs = 0
  startTs = Date.now()
  elapsedTime.value = '0:00'
  if (isRunning.value) {
    tickElapsedHud()
    startElapsedHudInterval()
  }
})

watch(isRunning, (running) => {
  if (!sequenceRunning.value || currentRoundIndex.value < 0) return
  if (!running) {
    frozenElapsedMs = Date.now() - startTs
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
  } else {
    startTs = Date.now() - frozenElapsedMs
    tickElapsedHud()
    startElapsedHudInterval()
  }
})

watch(sequenceRunning, (running) => {
  if (!running && timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
})
</script>

<style scoped>
.race-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.race-view-main {
  display: grid;
  grid-template-columns: 1fr minmax(260px, 300px);
  gap: 16px;
  align-items: start;
}

.race-view-bottom {
  display: grid;
  grid-template-columns: 1fr minmax(260px, 300px);
  gap: 16px;
  align-items: start;
}

@media (max-width: 900px) {
  .race-view-main,
  .race-view-bottom {
    grid-template-columns: 1fr;
  }
}

.race-view-track {
  min-width: 0;
  border-radius: 16px;
  overflow: hidden;
}

.race-view-hud {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
</style>
