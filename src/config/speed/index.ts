export const MAX_HORSE_SPEED_MPS = 19

export const SPEED_CHANGE_TYPES = {
  LINEAR: 'linear',
  EXPONENTIAL: 'exponential',
  SUDDEN: 'sudden',
  EASE_IN: 'ease-in',
  EASE_OUT: 'ease-out',
} as const

export type SpeedChangeType = (typeof SPEED_CHANGE_TYPES)[keyof typeof SPEED_CHANGE_TYPES]
