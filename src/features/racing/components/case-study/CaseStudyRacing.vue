<template>
  <section class="case-study" aria-label="Racing meet schedule and horse pool">
    <div class="case-head">
      <h2 class="case-title">Meet schedule &amp; horse pool</h2>
      <p class="case-desc">
        Build a six-round card: 20 horses in the pool, 10 starters each round, distances 1200–2200&nbsp;m.
        Generate fields, then start races for the 3D broadcast.
      </p>
    </div>

    <div class="case-actions">
      <button
        type="button"
        class="btn-gen"
        data-testid="generate-schedule"
        :disabled="sequenceRunning"
        @click="onGenerate"
      >
        Generate schedule &amp; pool
      </button>
      <button
        type="button"
        class="btn-start"
        data-testid="start-races"
        :disabled="!canStart"
        @click="onStart"
      >
        Start races
      </button>
      <button
        v-if="pool.length"
        type="button"
        class="btn-toggle-pool"
        data-testid="toggle-horse-pool"
        :aria-pressed="showHorsePool"
        @click="showHorsePool = !showHorsePool"
      >
        {{ showHorsePool ? 'Hide horse pool' : 'Show horse pool' }}
      </button>
      <div
        v-if="sequenceRunning || results.length > 0"
        class="case-actions-pause-reset"
      >
        <button
          v-if="sequenceRunning"
          type="button"
          class="btn-pause"
          data-testid="pause-races"
          @click="onTogglePause"
        >
          {{ isRunning ? 'Pause' : 'Resume' }}
        </button>
        <button
          type="button"
          class="btn-reset"
          data-testid="reset-races"
          @click="onReset"
        >
          Reset
        </button>
      </div>
    </div>

    <div
      v-if="pool.length"
      v-show="showHorsePool"
      class="horse-grid"
      data-testid="horse-pool"
    >
      <div
        v-for="h in pool"
        :key="h.id"
        class="horse-chip"
        :data-horse-id="h.id"
        :style="{ borderColor: h.color }"
      >
        <span class="chip-dot" :style="{ background: h.color }" />
        <div class="chip-main">
          <span class="chip-name">{{ h.name }}</span>
          <span class="chip-meta">{{ h.specialty }} · {{ h.archetype }}</span>
        </div>
        <span class="chip-cond">{{ h.condition }}</span>
      </div>
    </div>

    <div v-if="scheduleRows.length" class="rounds-stepper">
      <div
        v-for="(row, index) in scheduleRows"
        :key="row.round"
        class="step-item"
        :class="`step-state-${row.state}`"
      >
        <div class="step-marker">
          <div class="step-circle">
            <span v-if="row.state === 'done'" class="step-check">✓</span>
            <span v-else>{{ row.round }}</span>
          </div>
          <div
            v-if="index !== scheduleRows.length - 1"
            class="step-line"
            :class="`line-${row.state}`"
          />
        </div>
        <div class="step-info">
          <div class="step-distance">{{ row.distance }}m</div>
          <div class="step-surface">{{ row.surface }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import type { RootState } from '@/store/index'
import { StoreAction, StoreMutation } from '@/store/storeEnums'
import { terrainForRound } from '@/domain/racing/poolSchedule'
import { buildScheduleStepperRows } from '@/features/racing/utils/caseStudySchedule'

const store = useStore<RootState>()

const pool = computed(() => store.state.racing.pool)
const schedule = computed(() => store.state.racing.schedule)
const sequenceRunning = computed(() => store.state.racing.sequenceRunning)
const currentRoundIndex = computed(() => store.state.racing.currentRoundIndex)
const results = computed(() => store.state.racing.results)
const isRunning = computed(() => store.state.isRunning)

const showHorsePool = ref(true)

watch(sequenceRunning, (running) => {
  if (running) showHorsePool.value = false
})

const canStart = computed(
  () => !!schedule.value?.length && !sequenceRunning.value,
)

const scheduleRows = computed(() =>
  buildScheduleStepperRows(
    schedule.value,
    pool.value.length,
    results.value.length,
    sequenceRunning.value,
    currentRoundIndex.value,
    terrainForRound,
  ),
)

function onGenerate() {
  showHorsePool.value = true
  store.dispatch(StoreAction.GenerateRacingSchedule)
}

function onStart() {
  store.dispatch(StoreAction.StartRacingSequence)
}

function onTogglePause() {
  store.commit(StoreMutation.SetRunning, !isRunning.value)
}

function onReset() {
  showHorsePool.value = true
  store.commit(StoreMutation.SetRunning, false)
  store.dispatch(StoreAction.ResetSimulation)
  store.commit(StoreMutation.SetNumHorses, 20)
  store.commit(StoreMutation.SetTrackLength, 1000)
  store.commit(StoreMutation.RacingReset)
}
</script>

<style scoped>
.case-study {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.case-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 18px;
  color: #fff;
  margin-bottom: 4px;
}

.case-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  line-height: 1.5;
}

.case-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.case-actions-pause-reset {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  margin-left: auto;
}

.btn-gen,
.btn-start,
.btn-pause,
.btn-reset {
  font-family: monospace;
  font-size: 12px;
  font-weight: bold;
  padding: 10px 18px;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 0.15s, background 0.15s;
}

.btn-gen {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.85);
}

.btn-start {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #fff;
}

.btn-gen:hover:not(:disabled),
.btn-start:hover:not(:disabled),
.btn-pause:hover:not(:disabled),
.btn-reset:hover:not(:disabled) {
  transform: translateY(-1px);
}

.btn-pause {
  background: rgba(56, 189, 248, 0.15);
  border-color: rgba(56, 189, 248, 0.3);
  color: #7dd3fc;
}

.btn-pause:hover {
  background: rgba(56, 189, 248, 0.25);
}

.btn-reset {
  background: rgba(239, 68, 68, 0.15);
  border-color: rgba(239, 68, 68, 0.3);
  color: #fca5a5;
}

.btn-reset:hover {
  background: rgba(239, 68, 68, 0.25);
}

.btn-toggle-pool {
  font-family: monospace;
  font-size: 12px;
  font-weight: bold;
  padding: 10px 18px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.75);
  cursor: pointer;
  transition: transform 0.15s, background 0.15s;
}

.btn-toggle-pool:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.1);
}

.btn-gen:disabled,
.btn-start:disabled,
.btn-pause:disabled,
.btn-reset:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none;
}

.horse-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}

.horse-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(0, 0, 0, 0.25);
  font-family: monospace;
  font-size: 10px;
}

.chip-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.chip-meta {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.42);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.chip-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.surface-cell {
  text-transform: capitalize;
}

.chip-name {
  color: rgba(255, 255, 255, 0.9);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip-cond {
  color: #f97316;
  font-weight: bold;
}

.rounds-stepper {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-top: 10px;
  padding: 20px 10px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.01));
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.2);
  overflow: visible;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  flex: 1;
  min-width: 80px;
}

.step-marker {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  position: relative;
  margin-bottom: 12px;
}

.step-circle {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 700;
  font-size: 14px;
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.step-state-done .step-circle {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  box-shadow: 0 0 12px rgba(34, 197, 94, 0.45);
  border-color: #15803d;
}

.step-state-active .step-circle {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  box-shadow: 0 0 14px rgba(245, 158, 11, 0.6);
  border-color: #b45309;
  animation: pulse-active 1.4s ease-in-out infinite;
}

.step-state-upcoming .step-circle {
  background: rgba(255, 255, 255, 0.06);
  box-shadow: none;
  border-color: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.35);
}

@keyframes pulse-active {
  0%, 100% { box-shadow: 0 0 14px rgba(245, 158, 11, 0.6); }
  50%       { box-shadow: 0 0 22px rgba(245, 158, 11, 0.95); }
}

.step-check {
  font-size: 16px;
  line-height: 1;
}

.line-done   { background: rgba(34,  197, 94,  0.5); }
.line-active { background: linear-gradient(90deg, rgba(34, 197, 94, 0.5), rgba(245, 158, 11, 0.5)); }
.line-upcoming { background: rgba(255, 255, 255, 0.1); }

.step-state-done:hover .step-circle,
.step-state-active:hover .step-circle {
  transform: scale(1.1);
}

.step-line {
  position: absolute;
  top: 50%;
  left: calc(50% + 18px);
  width: calc(100% - 36px);
  height: 3px;
  transform: translateY(-50%);
  z-index: 1;
  border-radius: 2px;
}

.step-info {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-distance {
  font-size: 14px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.95);
  letter-spacing: 0.5px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  font-family: monospace;
}

.step-surface {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  text-transform: uppercase;
  letter-spacing: 1px;
  background: rgba(0,0,0,0.3);
  padding: 3px 8px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.1);
}
</style>
