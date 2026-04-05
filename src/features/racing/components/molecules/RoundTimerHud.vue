<template>
  <div class="round-timer-hud">
    <div class="round-timer-badge">
      <span class="live-dot" />
      <span class="rt-round">Round {{ roundNumber }}</span>
    </div>
    <div class="rt-timer">{{ elapsedTime }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  roundNumber: number
  elapsedTime: string
}>()
</script>

<style scoped>
.round-timer-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 14px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 12px;
  backdrop-filter: blur(6px);
}

.round-timer-badge {
  display: flex;
  align-items: center;
  gap: 8px;
}

.live-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
  animation: pulse-dot 1.2s ease-in-out infinite;
  flex-shrink: 0;
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.rt-round {
  font-family: 'Space Mono', monospace;
  font-size: 13px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.95);
  letter-spacing: 0.5px;
}

.rt-timer {
  font-family: 'Space Mono', monospace;
  font-size: 18px;
  font-weight: 700;
  color: #facc15;
  letter-spacing: 2px;
  text-shadow: 0 0 10px rgba(250, 204, 21, 0.4);
}
</style>
