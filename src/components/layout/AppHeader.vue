<template>
  <header class="app-header">
    <div class="header-left">
      <h1 class="title">INSIDER<span class="title-accent"> ONE</span></h1>
      <p class="subtitle">Live Horse Racing Platform</p>
    </div>
    <div class="header-badge" :class="{ live: isRunning }">
      <span class="badge-dot"></span>
      {{ isRunning ? 'LIVE' : 'IDLE' }}
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  isRunning: boolean
}>()
</script>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 0 18px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 20px;
}

.title {
  font-family: 'Playfair Display', serif;
  font-size: 28px;
  font-weight: 900;
  color: #fff;
  letter-spacing: -1px;
  line-height: 1;
}

.title-accent {
  color: var(--accent);
}

.subtitle {
  font-family: 'Space Mono', monospace;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.3);
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-top: 4px;
}

.header-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  font-family: 'Space Mono', monospace;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  letter-spacing: 2px;
  transition: all 0.3s;
}

.header-badge.live {
  border-color: rgba(34, 197, 94, 0.4);
  background: rgba(34, 197, 94, 0.08);
  color: #4ade80;
}

.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  transition: all 0.3s;
}

.header-badge.live .badge-dot {
  background: #4ade80;
  box-shadow: 0 0 8px #4ade80;
  animation: pulse 1.4s infinite;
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
