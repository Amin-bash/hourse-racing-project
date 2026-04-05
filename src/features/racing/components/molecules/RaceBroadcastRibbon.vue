<template>
  <div v-if="visible" class="broadcast-ribbon">
    <span class="live-dot" aria-hidden="true" />
    LIVE · Round {{ roundOneBased }} · {{ trackLength }}m · {{ terrain }} · {{ numHorses }} runners
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  visible: boolean
  currentRoundIndex: number
  trackLength: number
  terrain: string
  numHorses: number
}>()

const roundOneBased = computed(() => props.currentRoundIndex + 1)
</script>

<style scoped>
.broadcast-ribbon {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(239, 68, 68, 0.45);
  font-family: monospace;
  font-size: 10px;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 0.9);
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}
</style>
