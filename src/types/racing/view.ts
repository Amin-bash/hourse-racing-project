import type { Ref } from 'vue'

export type TrackedHorseCtx = {
  trackedHorseId: Ref<number>
  trackedAngle: Ref<string>
  currentHorseSpeedMult: Ref<number>
}
