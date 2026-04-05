export const HORSE3D_COAT = 0xb5734a
export const HORSE3D_COAT_DARK = 0x7a3e1a
export const HORSE3D_MANE = 0x3b1a06
export const HORSE3D_HOOF = 0x1a0d00
export const HORSE3D_EYE = 0x0d0706
export const HORSE3D_EYE_SHINE = 0xffffff
export const HORSE3D_NOSE = 0x8a3a1a

export type GaitId = 'walk' | 'trot' | 'canter' | 'gallop'

export const GAIT_PHASES: Record<GaitId, readonly number[]> = {
  walk: [0.0, 0.5, 0.5, 0.0],
  trot: [0.0, 0.5, 0.5, 0.0],
  canter: [0.0, 0.5, 0.75, 0.25],
  gallop: [0.0, 0.3, 0.6, 0.9],
}

export const GAIT_SPEED_WALK_MAX = 2.5
export const GAIT_SPEED_TROT_MAX = 5.5
export const GAIT_SPEED_CANTER_MAX = 9.5

export const LEG_LAYOUT = [
  { name: 'legFL' as const, x: 1.1, z: 0.42, isFront: true },
  { name: 'legFR' as const, x: 1.1, z: -0.42, isFront: true },
  { name: 'legHL' as const, x: -1.0, z: 0.42, isFront: false },
  { name: 'legHR' as const, x: -1.0, z: -0.42, isFront: false },
]

export const GAIT_AMP_WALK = 0.3
export const GAIT_AMP_TROT = 0.5
export const GAIT_AMP_CANTER = 0.7
export const GAIT_AMP_GALLOP = 0.9

export const LEG_SWING_FRONT = 0.55
export const LEG_SWING_HIND = 0.65
export const LEG_LIFT_FRONT = 0.9
export const LEG_LIFT_HIND = 1.1
export const LEG_ROOT_Y = 1.15
export const LEG_LIFT_Y_SCALE = 0.18

export const BOB_AMP_WALK = 0.03
export const BOB_AMP_TROT = 0.06
export const BOB_AMP_CANTER = 0.1
export const BOB_AMP_GALLOP = 0.14

export const ROLL_AMP_CANTER = 0.025
export const ROLL_AMP_GALLOP = 0.04

export const BODY_BOB_FREQ_MULT = 2
export const BODY_ROLL_X_SCALE = 0.3

export const NOD_AMP_WALK = 0.08
export const NOD_AMP_TROT = 0.05
export const NOD_AMP_CANTER = 0.03

export const TAIL_AMP_BASE = 0.15
export const TAIL_AMP_SPEED_SCALE = 0.35
export const TAIL_SWISH_FREQ = 1.3
export const TAIL_ROT_Z_BASE = 0.1
export const TAIL_ROT_Z_SCALE = 0.5
