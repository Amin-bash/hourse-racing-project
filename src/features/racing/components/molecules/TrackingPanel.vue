<template>
  <div class="tracking-panel">
    <div class="tracking-title">🎯 FOCUS TARGET</div>
    <select class="tracking-select" v-model="localTrackedHorseId">
      <option :value="-1">Pack Center (Default)</option>
      <option v-for="n in numHorses" :key="n" :value="n - 1">{{ laneLabel(n - 1) }}</option>
    </select>
    
    <div v-if="localTrackedHorseId !== -1" class="angle-grid">
      <button 
        v-for="ang in trackAngles" 
        :key="ang.id" 
        class="angle-btn" 
        :class="{ active: localTrackedAngle === ang.id }"
        @click="localTrackedAngle = ang.id"
      >
        {{ ang.label }}
      </button>
    </div>

    <div v-if="localTrackedHorseId !== -1" class="tracked-speed">
      <div class="ts-info">
        <span class="ts-label">Pack pace</span>
        <span class="ts-value" :style="{ color: speedColor }">{{ packPaceMps.toFixed(1) }}</span>
        <span class="ts-unit">m/s</span>
      </div>
      <p class="ts-hint">Stride / animation emphasis only (not extra m/s):</p>
      <input
        type="range"
        min="0.5"
        max="1.5"
        step="0.01"
        :value="localSpeedMult"
        @input="updateMultiplier"
        class="speed-slider"
        title="Visual stride multiplier"
      />
      <div class="ts-mult">×{{ Number(localSpeedMult).toFixed(2) }}</div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue'
import { MAX_HORSE_SPEED_MPS } from '@/store/speedConstants'
import { clampPackPaceMps } from '@/features/racing/utils/paceDisplay'
import { focusLaneLabel } from '@/features/racing/utils/laneLabel'

export default {
  name: 'TrackingPanel',
  props: {
    numHorses: { type: Number, required: true },
    laneLabels: { type: Array, default: null },
    currentSpeed: { type: Number, required: true },
    speedColor: { type: String, required: true },
    trackAngles: { type: Array, required: true },
    modelValue: { type: Number, default: -1 },
    trackedAngle: { type: String, default: 'front' }, 
    currentHorseSpeedMult: { type: Number, default: 1.0 },
  },
  emits: ['update:modelValue', 'update:trackedAngle', 'update:currentHorseSpeedMult'],
  setup(props, { emit }) {
    const localTrackedHorseId = computed({
      get: () => props.modelValue,
      set: (val) => emit('update:modelValue', val)
    });
    
    const localTrackedAngle = computed({
      get: () => props.trackedAngle,
      set: (val) => emit('update:trackedAngle', val)
    });

    const localSpeedMult = computed({
      get: () => props.currentHorseSpeedMult,
      set: (val) => emit('update:currentHorseSpeedMult', parseFloat(val))
    });

    const updateMultiplier = (e) => {
      localSpeedMult.value = e.target.value;
    };

    const packPaceMps = computed(() =>
      clampPackPaceMps(props.currentSpeed, MAX_HORSE_SPEED_MPS),
    )

    function laneLabel(laneIndex) {
      return focusLaneLabel(props.laneLabels, props.numHorses, laneIndex)
    }

    return {
      localTrackedHorseId,
      localTrackedAngle,
      localSpeedMult,
      updateMultiplier,
      packPaceMps,
      laneLabel,
    }
  }
}
</script>

<style scoped>
.tracking-panel {
  background: rgba(17, 24, 39, 0.92);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 12px;
  margin-top: 10px;
  width: 100%;
  max-width: 280px;
  box-sizing: border-box;
}
.tracking-title {
  font-family: monospace;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.92);
  font-weight: bold;
  margin-bottom: 8px;
  letter-spacing: 0.08em;
}
.tracking-select {
  width: 100%;
  background: rgba(26, 34, 54, 0.98);
  color: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  padding: 8px;
  font-family: monospace;
  font-size: 11px;
  margin-bottom: 8px;
  outline: none;
}
.angle-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.angle-btn {
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 7px 0;
  font-family: monospace;
  font-size: 10px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.angle-btn.active {
  background: rgba(249, 115, 22, 0.2);
  color: #ffedd5;
  border-color: rgba(251, 146, 60, 0.7);
  box-shadow: 0 0 12px rgba(249, 115, 22, 0.35);
}
.angle-btn:hover:not(.active) {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.16);
}

.tracked-speed {
  margin-top: 10px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}
.ts-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.speed-slider {
  width: 100%;
  accent-color: #f97316;
  cursor: pointer;
}
.ts-label {
  font-family: monospace;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.68);
  letter-spacing: 1px;
}
.ts-value {
  font-family: 'Courier New', monospace;
  font-size: 16px;
  font-weight: bold;
  text-shadow: 0 0 8px currentColor;
}
.ts-unit {
  font-family: monospace;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.55);
}

.ts-hint {
  margin: 0;
  font-size: 9px;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.52);
}

.ts-mult {
  text-align: center;
  font-family: monospace;
  font-size: 10px;
  color: rgba(249, 115, 22, 0.9);
}
</style>
