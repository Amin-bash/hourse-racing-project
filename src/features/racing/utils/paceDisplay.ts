export function clampPackPaceMps(speed: number, maxMps: number): number {
  if (!Number.isFinite(speed) || speed <= 0) return 0
  return Math.min(maxMps, speed)
}

export function speedColorFromPaceMps(s: number): string {
  if (s < 10) return '#4ade80'
  if (s < 14) return '#facc15'
  if (s < 17.5) return '#f97316'
  return '#ef4444'
}
