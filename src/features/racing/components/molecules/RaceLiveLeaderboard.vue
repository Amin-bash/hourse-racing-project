<template>
  <div v-if="rows.length" class="leaderboard-below" aria-live="polite" aria-label="Running order">
    <div class="lb-head">Running order</div>
    <ol class="lb-list">
      <li v-for="row in rows" :key="row.lane" class="lb-row">
        <span class="lb-rank">{{ row.rank }}</span>
        <span
          class="lb-swatch"
          :style="{ background: row.color, boxShadow: `0 0 0 1px ${row.color}` }"
          aria-hidden="true"
        />
        <div class="lb-body">
          <div class="lb-name-row">
            <span class="lb-name">{{ row.name }}</span>
            <span class="lb-pct">{{ row.progress.toFixed(1) }}%</span>
          </div>
          <div
            class="lb-bar-track"
            role="progressbar"
            :aria-valuenow="Math.round(row.progress)"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-label="`${row.name} progress`"
          >
            <div class="lb-bar-fill" :style="{ width: row.progress + '%', background: row.color }" />
          </div>
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import type { LeaderboardRow } from '@/types/racing'

defineProps<{
  rows: LeaderboardRow[]
}>()
</script>

<style scoped>
.leaderboard-below {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 10px 12px 12px;
  width: 100%;
  box-sizing: border-box;
}

.lb-head {
  font-family: monospace;
  font-size: 9px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: rgba(250, 204, 21, 0.9);
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.lb-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lb-row {
  display: grid;
  grid-template-columns: 26px 10px 1fr;
  align-items: start;
  gap: 10px;
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.88);
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
}

.lb-rank {
  font-weight: 700;
  color: rgba(255, 255, 255, 0.5);
  text-align: right;
  line-height: 1.2;
  padding-top: 2px;
}

.lb-swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-top: 4px;
  flex-shrink: 0;
}

.lb-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.lb-name-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.lb-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
}

.lb-pct {
  flex-shrink: 0;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.45);
  font-variant-numeric: tabular-nums;
}

.lb-bar-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.lb-bar-fill {
  height: 100%;
  border-radius: 999px;
  min-width: 0;
  transition: width 0.12s linear;
  opacity: 0.92;
}
</style>
