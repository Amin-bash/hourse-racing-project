import { SPEED_CHANGE_TYPES, MAX_HORSE_SPEED_MPS } from '@/config/speed'
import type { TimelineEvent } from '@/types/app'

export function normalizeTimelineEvent(e: TimelineEvent): TimelineEvent {
  const triggerAt = Math.round(Number(e.triggerAt) * 10) / 10
  const targetSpeed = Math.min(
    MAX_HORSE_SPEED_MPS,
    Math.max(0.5, Math.round(Number(e.targetSpeed) * 100) / 100),
  )
  const rate = Math.max(0.05, Math.round(Number(e.rate) * 100) / 100)
  return { ...e, triggerAt, targetSpeed, rate }
}

export function createTimelineEvent(overrides: Partial<TimelineEvent> = {}): TimelineEvent {
  const raw: TimelineEvent = {
    id: overrides.id ?? Date.now() + Math.random(),
    triggerAt: overrides.triggerAt ?? 5,
    targetSpeed: overrides.targetSpeed ?? 5,
    changeType: overrides.changeType ?? SPEED_CHANGE_TYPES.LINEAR,
    rate: overrides.rate ?? 1,
    label: overrides.label ?? 'Speed Change',
    triggered: overrides.triggered ?? false,
  }
  return normalizeTimelineEvent(raw)
}
