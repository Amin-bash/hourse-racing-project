<template>
  <div class="hud-stack">
    <div class="position-badge">
      <span class="pos-icon">🏇</span>
      <span class="pos-text">{{ leaderMeters.toFixed(0) }}m</span>
    </div>
    <div class="horse-count-badge">
      <span class="hc-num">{{ numHorses }}</span>
      <span class="hc-label">HORSES</span>
    </div>
  </div>

  <div class="distance-bar">
    <div class="dist-fill" :style="{ width: (horseX % 100) + '%' }"></div>
    <div class="dist-text">
      <span class="dist-primary">Leader {{ (horseX % 100).toFixed(0) }}%</span>
      <span class="dist-sub">of {{ trackLength }}m</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  leaderMeters: number
  numHorses: number
  horseX: number
  trackLength: number
}>()
</script>

<style scoped>
.hud-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.position-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 6px 12px;
}

.pos-text {
  font-family: 'Courier New', monospace;
  font-size: 14px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.88);
}

.horse-count-badge {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 5px 10px;
}

.hc-num {
  font-family: monospace;
  font-size: 16px;
  font-weight: bold;
  color: #f97316;
}

.hc-label {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.4);
  letter-spacing: 2px;
}

.distance-bar {
  position: relative;
  min-height: 40px;
  padding: 8px 12px 10px;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  overflow: hidden;
}

.dist-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 3px;
  background: linear-gradient(90deg, #4ade80, #facc15, #f97316);
  border-radius: 0 2px 0 0;
  max-width: 100%;
  transition: width 0.15s linear;
}

.dist-text {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dist-primary {
  font-family: monospace;
  font-size: 11px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.9);
}

.dist-sub {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.4);
}
</style>
