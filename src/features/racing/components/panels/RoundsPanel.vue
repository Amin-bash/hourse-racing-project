<template>
  <div class="rounds-panel">
    <div class="panel-title">
      <span class="icon">🏁</span> Rounds
    </div>

    <p class="panel-note">
      Six heats from the generated program: distance, surface, and status. Results fill in as each broadcast finishes.
    </p>

    <div v-if="!schedule?.length" class="empty-state">
      Generate a program above, then start races to run through every round.
    </div>

    <ul v-else class="rounds-list" aria-label="Race rounds">
      <li
        v-for="(round, idx) in schedule"
        :key="round.roundIndex"
        class="round-row"
        :class="[rowClass(idx), { 'is-active': activeRoundIndex === idx }]"
        @click="toggleRound(idx)"
      >
        <div class="round-header-row">
          <div class="round-head">
            <span class="round-num">R{{ idx + 1 }}</span>
            <span class="round-distance">{{ round.distanceMeters }}m</span>
            <span class="round-surface">{{ terrainForRound(idx) }}</span>
          </div>
          <div class="round-badge-wrap">
            <span class="round-badge" :class="badgeClass(idx)">{{ badgeLabel(idx) }}</span>
          </div>
        </div>
        
        <div class="round-body-wrapper">
          <div class="round-body">
            <div v-if="resultLine(idx)" class="round-result">{{ resultLine(idx) }}</div>
            <div v-else-if="runnerSummary(idx)" class="round-runners">{{ runnerSummary(idx) }}</div>
          </div>
        </div>
      </li>
    </ul>

    <div v-if="schedule?.length && sequenceSummary" class="footer-bar">
      {{ sequenceSummary }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import type { RootState } from '@/store/index'
import { ROUND_COUNT, poolHorseLabel } from '@/domain/racing/constants'
import { terrainForRound } from '@/domain/racing/poolSchedule'
import { BROADCAST_FINISH_PROGRESS } from '@/config/racing/racePacing'
import type { RoundRowState } from '@/types/racing'
import {
  formatResultLine,
  formatRunnerSummary,
  computeRoundRowState,
  roundRowClass as cssClassForRoundState,
  roundBadgeLabel as labelForRoundState,
  roundBadgeClass as badgeClassForRoundState,
} from '@/features/racing/utils/roundsPanel'

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const store = useStore<RootState>()

const schedule = computed(() => store.state.racing.schedule)
const results = computed(() => store.state.racing.results)
const sequenceRunning = computed(() => store.state.racing.sequenceRunning)
const currentRoundIndex = computed(() => store.state.racing.currentRoundIndex)
const isRunning = computed(() => store.state.isRunning)
const horseProgress = computed(() => store.state.racing.horseProgress)
const pool = computed(() => store.state.racing.pool)

const activeRoundIndex = ref(Math.max(0, currentRoundIndex.value))

watch(activeRoundIndex, (val) => {
  emit('update:modelValue', val)
}, { immediate: true })

watch(currentRoundIndex, (newVal) => {
  if (newVal >= 0 && newVal < (schedule.value?.length || 6)) {
    activeRoundIndex.value = newVal
  }
})

function toggleRound(idx: number) {
  activeRoundIndex.value = activeRoundIndex.value === idx ? -1 : idx
}

const midRoundPaused = computed(() => {
  if (!sequenceRunning.value || isRunning.value) return false
  const hp = horseProgress.value
  if (!hp.length) return false
  return hp.some((p) => p > 0.05 && p < BROADCAST_FINISH_PROGRESS - 0.2)
})

function roundRowCtx(roundIndex: number) {
  return {
    roundIndex,
    schedule: schedule.value,
    results: results.value,
    sequenceRunning: sequenceRunning.value,
    currentRoundIndex: currentRoundIndex.value,
    isRunning: isRunning.value,
    horseProgress: horseProgress.value,
    broadcastFinishProgress: BROADCAST_FINISH_PROGRESS,
  }
}

function resultLine(roundIndex: number): string {
  return formatResultLine(results.value[roundIndex])
}

function runnerSummary(roundIndex: number): string {
  return formatRunnerSummary(roundIndex, schedule.value, pool.value, poolHorseLabel)
}

function rowState(roundIndex: number): RoundRowState {
  return computeRoundRowState(roundRowCtx(roundIndex))
}

function rowClass(roundIndex: number): string {
  return cssClassForRoundState(rowState(roundIndex))
}

function badgeLabel(roundIndex: number): string {
  return labelForRoundState(rowState(roundIndex))
}

function badgeClass(roundIndex: number): string {
  return badgeClassForRoundState(rowState(roundIndex))
}

const sequenceSummary = computed(() => {
  if (!schedule.value?.length) return ''
  if (sequenceRunning.value && currentRoundIndex.value >= 0) {
    const n = currentRoundIndex.value + 1
    const surf = terrainForRound(currentRoundIndex.value)
    if (isRunning.value) {
      return `Broadcast: round ${n} of ${ROUND_COUNT} · ${surf}`
    }
    if (midRoundPaused.value) {
      return `Round ${n} of ${ROUND_COUNT} · paused — press Resume to continue · ${surf}`
    }
    return `Round ${n} of ${ROUND_COUNT} · starting shortly`
  }
  if (results.value.length === ROUND_COUNT) {
    return 'Program complete — all six rounds in the books.'
  }
  if (results.value.length > 0 && !sequenceRunning.value) {
    return `Stopped after ${results.value.length} round(s).`
  }
  return 'Press Start races to begin the program.'
})
</script>

<style scoped>
.rounds-panel {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel-title {
  font-family: Georgia, serif;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  text-transform: uppercase;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.panel-note {
  font-size: 10px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.42);
  margin: -4px 0 4px;
}

.empty-state {
  text-align: center;
  padding: 20px 12px;
  color: rgba(255, 255, 255, 0.28);
  font-family: monospace;
  font-size: 11px;
  font-style: italic;
  line-height: 1.5;
}

.rounds-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: min(52vh, 360px);
  overflow-y: auto;
  padding-right: 2px;
}

.rounds-list::-webkit-scrollbar {
  width: 4px;
}
.rounds-list::-webkit-scrollbar-track {
  background: transparent;
}
.rounds-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 2px;
}

.round-row {
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  transition: border-color 0.2s, background 0.2s;
  cursor: pointer;
}

.round-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.round-body-wrapper {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease, padding 0.3s ease;
  width: 100%;
}

.round-row.is-active .round-body-wrapper {
  grid-template-rows: 1fr;
  padding-top: 8px;
}

.round-body {
  overflow: hidden;
}

.round-row.state-complete {
  opacity: 0.72;
  border-color: rgba(74, 222, 128, 0.15);
  background: rgba(74, 222, 128, 0.05);
}

.round-row.state-live {
  border-color: rgba(239, 68, 68, 0.45);
  background: rgba(239, 68, 68, 0.06);
  box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.12);
}

.round-row.state-gap {
  border-color: rgba(250, 204, 21, 0.35);
  background: rgba(250, 204, 21, 0.06);
}

.round-row.state-paused {
  border-color: rgba(56, 189, 248, 0.4);
  background: rgba(56, 189, 248, 0.08);
}

.round-row.state-ready {
  border-color: rgba(56, 189, 248, 0.25);
}

.round-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
  font-family: monospace;
  font-size: 11px;
}

.round-num {
  font-weight: 700;
  color: #f97316;
}

.round-distance {
  color: rgba(255, 255, 255, 0.88);
}

.round-surface {
  text-transform: capitalize;
  color: rgba(250, 204, 21, 0.85);
  font-size: 10px;
}

.round-result {
  margin-top: 6px;
  font-family: monospace;
  font-size: 9px;
  line-height: 1.45;
  color: rgba(167, 252, 193, 0.88);
  white-space: normal;
  word-break: break-word;
}

.round-runners {
  margin-top: 6px;
  font-size: 9px;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.38);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.round-badge-wrap {
  flex-shrink: 0;
  padding-top: 2px;
}

.round-badge {
  display: inline-block;
  font-family: monospace;
  font-size: 9px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.45);
}

.badge-complete {
  color: #4ade80;
  border-color: rgba(74, 222, 128, 0.35);
  background: rgba(74, 222, 128, 0.08);
}

.badge-live {
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.45);
  background: rgba(239, 68, 68, 0.12);
  animation: pulse-soft 1.4s ease-in-out infinite;
}

.badge-gap {
  color: #facc15;
  border-color: rgba(250, 204, 21, 0.35);
  background: rgba(250, 204, 21, 0.08);
}

.badge-paused {
  color: #7dd3fc;
  border-color: rgba(56, 189, 248, 0.4);
  background: rgba(56, 189, 248, 0.1);
}

.badge-ready {
  color: #7dd3fc;
  border-color: rgba(56, 189, 248, 0.35);
  background: rgba(56, 189, 248, 0.08);
}

.badge-upcoming {
  color: rgba(255, 255, 255, 0.35);
}

@keyframes pulse-soft {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.65;
  }
}

.footer-bar {
  padding: 8px 10px;
  background: rgba(250, 200, 80, 0.07);
  border: 1px solid rgba(250, 200, 80, 0.2);
  border-radius: 7px;
  font-family: monospace;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.72);
  line-height: 1.4;
}
</style>
