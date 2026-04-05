import { START_GRID_BACK_METERS, TRACK_AXIS_INSET } from '@/config/track'

export function raceProgressToWorldX(progressPercent: number, trackLengthMeters: number): number {
  const TL = trackLengthMeters
  const startLine = -TL / 2 + TRACK_AXIS_INSET
  const gridStart = startLine - START_GRID_BACK_METERS
  const finish = TL / 2 - TRACK_AXIS_INSET
  const span = finish - gridStart
  const u = Math.min(100, Math.max(0, progressPercent)) / 100
  return gridStart + u * span
}
