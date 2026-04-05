<template>
  <div class="cam-block">
    <div class="cam-block-title">Camera</div>
    <p v-if="autoCamOn" class="cam-auto-hint">Cuts away ~8–15s, holds 2–3s, back to 1–2</p>
    <div class="cam-selector">
      <button
        v-for="mode in cameraModes"
        :key="mode.id"
        type="button"
        class="cam-btn"
        :class="{ active: modelValue === mode.id }"
        :title="mode.desc"
        @click="$emit('update:modelValue', mode.id)"
      >
        <span class="cam-icon">{{ mode.icon }}</span>
        <span class="cam-name">{{ mode.label }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: string
  autoCamOn: boolean
  cameraModes: readonly { id: string; label: string; icon: string; desc: string }[]
}>()

defineEmits<{
  'update:modelValue': [id: string]
}>()
</script>

<style scoped>
.cam-block {
  background: rgba(17, 24, 39, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 10px;
}

.cam-block-title {
  font-family: monospace;
  font-size: 10px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.72);
  margin-bottom: 6px;
}

.cam-auto-hint {
  font-size: 9px;
  color: rgba(250, 204, 21, 0.88);
  margin: -2px 0 6px;
  line-height: 1.35;
}

.cam-selector {
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-height: 220px;
  overflow-y: auto;
  scroll-behavior: smooth;
  scrollbar-width: thin;
  scrollbar-color: rgba(249, 115, 22, 0.65) rgba(255, 255, 255, 0.08);
  padding-right: 4px;
}

.cam-selector::-webkit-scrollbar {
  width: 8px;
}

.cam-selector::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.06);
  border-radius: 6px;
}

.cam-selector::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, rgba(249, 115, 22, 0.55), rgba(234, 88, 12, 0.75));
  border-radius: 6px;
  border: 2px solid rgba(17, 24, 39, 0.9);
}

.cam-selector::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, rgba(251, 146, 60, 0.75), rgba(249, 115, 22, 0.9));
}

.cam-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.78);
  padding: 6px 9px;
  font-family: monospace;
  font-size: 11px;
  cursor: pointer;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.cam-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.cam-btn.active {
  background: rgba(249, 115, 22, 0.22);
  border-color: rgba(251, 146, 60, 0.65);
  color: #fdba74;
  box-shadow: 0 0 0 1px rgba(249, 115, 22, 0.15);
}
</style>
