import type { Store } from 'vuex'
import type { RootState } from '@/store/index'
import type { SimulationLoop } from '@/types/app'
import { StoreAction } from '@/store/storeEnums'

export type { SimulationLoop }

export function createSimulationLoop(
  store: Store<RootState>,
  options: { e2eSimScale?: number } = {},
): SimulationLoop {
  const scale = options.e2eSimScale ?? 1
  let rafId: number | null = null
  let lastTimestamp: number | null = null

  const loop = (timestamp: number) => {
    if (lastTimestamp !== null) {
      const raw = Math.min((timestamp - lastTimestamp) / 1000, 0.05)
      const simDelta = Math.min(raw, 0.04) * scale
      store.dispatch(StoreAction.Tick, { simDelta })
    }
    lastTimestamp = timestamp
    rafId = requestAnimationFrame(loop)
  }

  return {
    start() {
      lastTimestamp = null
      rafId = requestAnimationFrame(loop)
    },
    stop() {
      if (rafId != null) cancelAnimationFrame(rafId)
      rafId = null
    },
  }
}
