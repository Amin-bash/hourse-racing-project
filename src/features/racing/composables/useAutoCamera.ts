import { watch, onUnmounted, type Ref, type ComputedRef } from 'vue'

const AUTO_CAM_IDS = ['side', 'follow', 'overhead', 'grandstand', 'rear', 'cinematic'] as const

function pickNextCam(cur: string): string {
  const opts = AUTO_CAM_IDS.filter((id) => id !== cur)
  return opts[Math.floor(Math.random() * opts.length)] ?? 'side'
}

export function useAutoCameraRotation(
  liveCameraMode: Ref<string>,
  autoCamOn: ComputedRef<boolean>,
): void {
  let camInterval: ReturnType<typeof setInterval> | null = null

  watch(
    autoCamOn,
    (live) => {
      if (camInterval) {
        clearInterval(camInterval)
        camInterval = null
      }
      if (!live) return
      camInterval = setInterval(() => {
        liveCameraMode.value = pickNextCam(liveCameraMode.value)
      }, 8000 + Math.random() * 7000)
    },
    { immediate: true },
  )

  onUnmounted(() => {
    if (camInterval) clearInterval(camInterval)
  })
}
