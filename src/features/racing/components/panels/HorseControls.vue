<template>
  <div class="controls">
    <div class="control-group">
      <button
        class="btn btn-start"
        :disabled="startDisabled"
        :title="startTitle"
        @click="start"
      >
        {{ startLabel }}
      </button>
      <button class="btn btn-stop" :disabled="!isRunning" @click="stop">
        ⏸ Pause
      </button>
      <button class="btn btn-reset" :disabled="sequenceRunning && isRunning" @click="reset">
        ↺ Reset
      </button>
    </div>

    <p v-if="raceDriven" class="race-hint">
      Track length, field size, starting pace, and the broadcast timeline are set from each scheduled round. Start the program from <strong>Race program</strong> above.
    </p>

    <template v-if="!raceDriven">
      <div class="control-section">
        <div class="section-label">Starting speed (≈ gallop m/s)</div>
        <div class="slider-row">
          <input type="range" min="8" max="19" step="0.2"
            :value="baseSpeed"
            :disabled="isRunning"
            @input="setBaseSpeed($event.target.value)"
          />
          <span class="slider-val">{{ Number(baseSpeed).toFixed(1) }} m/s</span>
        </div>
      </div>

      <div class="control-section">
        <div class="section-label">Number of Horses</div>
        <div class="slider-row">
          <input type="range" min="2" max="30" step="1"
            :value="numHorses"
            :disabled="isRunning"
            @input="setNumHorses($event.target.value)"
          />
          <span class="slider-val horse-count">{{ numHorses }} 🏇</span>
        </div>
      </div>

      <div class="control-section">
        <div class="section-label">Track Length</div>
        <div class="slider-row">
          <input type="range" min="100" max="3000" step="50"
            :value="trackLength"
            :disabled="isRunning"
            @input="setTrackLength($event.target.value)"
          />
          <span class="slider-val">{{ trackLength }} m</span>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="control-section readonly-block">
        <div class="section-label">Live race parameters</div>
        <div class="readonly-grid">
          <div class="readonly-row">
            <span>Round</span>
            <strong>{{ displayRound }}</strong>
          </div>
          <div class="readonly-row">
            <span>Track</span>
            <strong>{{ trackLength }} m</strong>
          </div>
          <div class="readonly-row">
            <span>Runners</span>
            <strong>{{ numHorses }}</strong>
          </div>
          <div class="readonly-row">
            <span>Base pace</span>
            <strong>{{ Number(baseSpeed).toFixed(1) }} m/s</strong>
          </div>
        </div>
      </div>
    </template>

    <div class="stats-row">
      <div class="stat">
        <div class="stat-label">Real elapsed</div>
        <div class="stat-value">{{ wallElapsedSec.toFixed(1) }}s</div>
      </div>
      <div class="stat">
        <div class="stat-label">Sim time</div>
        <div class="stat-value" title="Simulation clock (timeline & chart); advances with wall time">{{ simulationTime.toFixed(1) }}s</div>
      </div>
      <div class="stat">
        <div class="stat-label">Speed</div>
        <div class="stat-value" :style="{ color: speedColor }">{{ displayPaceMps.toFixed(2) }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Target</div>
        <div class="stat-value">{{ targetSpeed.toFixed(1) }}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Δ Status</div>
        <div class="stat-value delta" :class="deltaClass">{{ deltaStatus }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { ROUND_COUNT } from '@/domain/racing/constants'
import { MAX_HORSE_SPEED_MPS } from '@/store/speedConstants'
import { clampPackPaceMps, speedColorFromPaceMps } from '@/features/racing/utils/paceDisplay'
import { StoreMutation, StoreAction } from '@/store/storeEnums'

export default {
  name: 'HorseControls',
  setup() {
    const store = useStore()

    const isRunning = computed(() => store.state.isRunning)
    const schedule = computed(() => store.state.racing.schedule)
    const sequenceRunning = computed(() => store.state.racing.sequenceRunning)
    const currentRoundIndex = computed(() => store.state.racing.currentRoundIndex)
    const raceDriven = computed(() => !!schedule.value?.length)
    const displayRound = computed(() =>
      sequenceRunning.value && currentRoundIndex.value >= 0
        ? `${currentRoundIndex.value + 1} / ${ROUND_COUNT}`
        : '—',
    )

    const startDisabled = computed(
      () => isRunning.value || (raceDriven.value && !sequenceRunning.value),
    )
    const startLabel = computed(() =>
      raceDriven.value && sequenceRunning.value && !isRunning.value ? '▶ Resume' : '▶ Start',
    )
    const startTitle = computed(() => {
      if (isRunning.value) return ''
      if (raceDriven.value && !sequenceRunning.value) {
        return 'Use “Start races” in the race program above'
      }
      if (raceDriven.value && sequenceRunning.value) {
        return 'Continue the current round from this point'
      }
      return ''
    })

    const baseSpeed = computed(() => store.state.baseSpeed)
    const currentSpeed = computed(() => store.state.currentSpeed)
    const displayPaceMps = computed(() =>
      clampPackPaceMps(currentSpeed.value, MAX_HORSE_SPEED_MPS),
    )
    const targetSpeed = computed(() => store.state.targetSpeed)
    const wallElapsedSec = computed(() => store.state.wallElapsedSec)
    const simulationTime = computed(() => store.state.simulationTime)

    const speedColor = computed(() => speedColorFromPaceMps(displayPaceMps.value))

    const deltaStatus = computed(() => {
      const diff = targetSpeed.value - currentSpeed.value
      if (Math.abs(diff) < 0.1) return 'Steady'
      return diff > 0 ? '↑ Accel' : '↓ Decel'
    })

    const deltaClass = computed(() => {
      const diff = targetSpeed.value - currentSpeed.value
      if (Math.abs(diff) < 0.1) return 'steady'
      return diff > 0 ? 'accel' : 'decel'
    })

    const start = () => store.dispatch(StoreAction.StartSimulation)
    const stop = () => store.dispatch(StoreAction.StopSimulation)
    const reset = () => store.dispatch(StoreAction.ResetSimulation)
    const setBaseSpeed = (v) => store.commit(StoreMutation.SetBaseSpeed, Number(v))

    const numHorses = computed(() => store.state.numHorses)
    const setNumHorses = (v) => store.commit(StoreMutation.SetNumHorses, Number(v))

    const trackLength = computed(() => store.state.trackLength)
    const setTrackLength = (v) => store.commit(StoreMutation.SetTrackLength, Number(v))

    return {
      isRunning,
      raceDriven,
      sequenceRunning,
      startDisabled,
      startLabel,
      startTitle,
      displayRound,
      baseSpeed,
      currentSpeed,
      displayPaceMps,
      targetSpeed,
      wallElapsedSec,
      simulationTime,
      speedColor,
      deltaStatus,
      deltaClass,
      start,
      stop,
      reset,
      setBaseSpeed,
      numHorses,
      setNumHorses,
      trackLength,
      setTrackLength,
    }
  },
}
</script>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.control-group {
  display: flex;
  gap: 8px;
}

.btn {
  flex: 1;
  padding: 9px 0;
  border-radius: 7px;
  border: 1px solid transparent;
  font-family: monospace;
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
  letter-spacing: 0.5px;
  transition: all 0.15s;
}

.btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  transform: none !important;
}

.btn-start {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: white;
}
.btn-start:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(34,197,94,0.4); }

.btn-stop {
  background: linear-gradient(135deg, #eab308, #ca8a04);
  color: white;
}
.btn-stop:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(234,179,8,0.4); }

.btn-reset {
  background: rgba(255,255,255,0.08);
  border-color: rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.7);
}
.btn-reset:hover { background: rgba(255,255,255,0.14); transform: translateY(-1px); }

.control-section {
  padding: 10px 12px;
  background: rgba(0,0,0,0.25);
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.06);
}

.section-label {
  font-family: monospace;
  font-size: 10px;
  color: rgba(255,255,255,0.4);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 8px;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.slider-row input[type="range"] {
  flex: 1;
  accent-color: #f97316;
}

.slider-val {
  font-family: monospace;
  font-size: 13px;
  color: #f97316;
  width: 62px;
  text-align: right;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.stat {
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 7px;
  padding: 8px 6px;
  text-align: center;
}

.stat-label {
  font-family: monospace;
  font-size: 8px;
  color: rgba(255,255,255,0.35);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.stat-value {
  font-family: 'Courier New', monospace;
  font-size: 13px;
  font-weight: bold;
  color: rgba(255,255,255,0.85);
}

.delta.accel { color: #4ade80; }
.delta.decel { color: #f87171; }
.delta.steady { color: #94a3b8; }

.race-hint {
  font-size: 10px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.45);
  margin: 0;
  padding: 8px 10px;
  background: rgba(249, 115, 22, 0.08);
  border-radius: 8px;
  border: 1px solid rgba(249, 115, 22, 0.2);
}

.readonly-block .readonly-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.readonly-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
}

.readonly-row strong {
  color: #f97316;
  font-family: 'Courier New', monospace;
}
</style>
