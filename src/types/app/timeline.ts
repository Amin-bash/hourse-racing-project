import type { SpeedChangeType } from '@/config/speed'

export interface TimelineEvent {
  id: number
  triggerAt: number
  targetSpeed: number
  changeType: SpeedChangeType
  rate: number
  label: string
  triggered: boolean
}

export interface NextEventForm {
  triggerAt: number
  targetSpeed: number
  changeType: SpeedChangeType
  rate: number
  label: string
}
