export function formatElapsedSinceStart(startMs: number, nowMs: number = Date.now()): string {
  const sec = Math.floor((nowMs - startMs) / 1000)
  const m = Math.floor(sec / 60)
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}
