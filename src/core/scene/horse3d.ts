import * as THREE from 'three'
import { MAX_HORSE_SPEED_MPS } from '@/config/speed'
import {
  HORSE3D_COAT,
  HORSE3D_COAT_DARK,
  HORSE3D_MANE,
  HORSE3D_HOOF,
  HORSE3D_EYE,
  HORSE3D_EYE_SHINE,
  HORSE3D_NOSE,
  GAIT_PHASES,
  GAIT_SPEED_WALK_MAX,
  GAIT_SPEED_TROT_MAX,
  GAIT_SPEED_CANTER_MAX,
  LEG_LAYOUT,
  GAIT_AMP_WALK,
  GAIT_AMP_TROT,
  GAIT_AMP_CANTER,
  GAIT_AMP_GALLOP,
  LEG_SWING_FRONT,
  LEG_SWING_HIND,
  LEG_LIFT_FRONT,
  LEG_LIFT_HIND,
  LEG_ROOT_Y,
  LEG_LIFT_Y_SCALE,
  BOB_AMP_WALK,
  BOB_AMP_TROT,
  BOB_AMP_CANTER,
  BOB_AMP_GALLOP,
  ROLL_AMP_CANTER,
  ROLL_AMP_GALLOP,
  BODY_BOB_FREQ_MULT,
  BODY_ROLL_X_SCALE,
  NOD_AMP_WALK,
  NOD_AMP_TROT,
  NOD_AMP_CANTER,
  TAIL_AMP_BASE,
  TAIL_AMP_SPEED_SCALE,
  TAIL_SWISH_FREQ,
  TAIL_ROT_Z_BASE,
  TAIL_ROT_Z_SCALE,
  type GaitId,
} from '@/config/horse/horse3d'
import type { LegPivot } from '@/types/horse'

function capsuleGeom(radius: number, length: number, segs = 8): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(radius, radius, length, segs, 1)
}

const COAT = new THREE.MeshStandardMaterial({ color: HORSE3D_COAT, roughness: 0.8, metalness: 0.05 })
const COAT_DARK = new THREE.MeshStandardMaterial({ color: HORSE3D_COAT_DARK, roughness: 0.85, metalness: 0.0 })
const MANE = new THREE.MeshStandardMaterial({ color: HORSE3D_MANE, roughness: 0.9 })
const HOOF = new THREE.MeshStandardMaterial({ color: HORSE3D_HOOF, roughness: 0.7 })
const EYE = new THREE.MeshStandardMaterial({ color: HORSE3D_EYE, roughness: 0.3, metalness: 0.5 })
const EYE_SHINE = new THREE.MeshStandardMaterial({ color: HORSE3D_EYE_SHINE, roughness: 0.1, metalness: 0.8 })
const NOSE = new THREE.MeshStandardMaterial({ color: HORSE3D_NOSE, roughness: 0.9 })

export function buildHorse() {
  const root = new THREE.Group()
  root.name = 'horse'

  const bodyGeo = new THREE.SphereGeometry(1, 12, 8)
  bodyGeo.scale(1.8, 1.0, 0.9)
  const body = new THREE.Mesh(bodyGeo, COAT)
  body.name = 'body'
  body.position.set(0, 1.6, 0)
  body.castShadow = true
  root.add(body)

  const chestGeo = new THREE.SphereGeometry(0.75, 10, 8)
  chestGeo.scale(1.0, 0.85, 0.8)
  const chest = new THREE.Mesh(chestGeo, COAT)
  chest.position.set(1.35, 1.5, 0)
  chest.castShadow = true
  root.add(chest)

  const rumpGeo = new THREE.SphereGeometry(0.78, 10, 8)
  rumpGeo.scale(1.0, 0.88, 0.82)
  const rump = new THREE.Mesh(rumpGeo, COAT)
  rump.position.set(-1.3, 1.65, 0)
  rump.castShadow = true
  root.add(rump)

  const neckGeo = capsuleGeom(0.38, 1.3, 10)
  const neck = new THREE.Mesh(neckGeo, COAT)
  neck.name = 'neck'
  neck.position.set(1.5, 2.35, 0)
  neck.rotation.z = -0.55
  neck.castShadow = true
  root.add(neck)

  const headGroup = new THREE.Group()
  headGroup.name = 'headGroup'
  headGroup.position.set(2.15, 3.0, 0)

  const skullGeo = new THREE.SphereGeometry(0.48, 10, 8)
  skullGeo.scale(1.4, 1.0, 0.88)
  const skull = new THREE.Mesh(skullGeo, COAT)
  skull.castShadow = true
  headGroup.add(skull)

  const muzzleGeo = new THREE.SphereGeometry(0.32, 8, 6)
  muzzleGeo.scale(1.6, 0.8, 0.9)
  const muzzle = new THREE.Mesh(muzzleGeo, COAT)
  muzzle.position.set(0.55, -0.1, 0)
  headGroup.add(muzzle)

  const nostrilGeo = new THREE.SphereGeometry(0.07, 6, 4)
  const nostrilL = new THREE.Mesh(nostrilGeo, NOSE)
  nostrilL.position.set(0.82, -0.07, 0.13)
  headGroup.add(nostrilL)

  const nostrilR = nostrilL.clone()
  nostrilR.position.set(0.82, -0.07, -0.13)
  headGroup.add(nostrilR)

  const eyeGeo = new THREE.SphereGeometry(0.09, 8, 6)
  const eyeL = new THREE.Mesh(eyeGeo, EYE)
  eyeL.position.set(0.2, 0.2, 0.42)
  headGroup.add(eyeL)
  const shineL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), EYE_SHINE)
  shineL.position.set(0.23, 0.23, 0.49)
  headGroup.add(shineL)

  const eyeR = eyeL.clone()
  eyeR.position.set(0.2, 0.2, -0.42)
  headGroup.add(eyeR)
  const shineR = shineL.clone()
  shineR.position.set(0.23, 0.23, -0.49)
  headGroup.add(shineR)

  const earGeo = new THREE.ConeGeometry(0.1, 0.28, 6)
  const earL = new THREE.Mesh(earGeo, COAT)
  earL.position.set(-0.15, 0.55, 0.2)
  earL.rotation.z = 0.2
  headGroup.add(earL)
  const earR = earL.clone()
  earR.position.set(-0.15, 0.55, -0.2)
  earR.rotation.z = 0.2
  headGroup.add(earR)

  root.add(headGroup)

  const maneTuft = (ox: number, oy: number, oz: number, ry: number) => {
    const g = new THREE.SphereGeometry(0.14, 6, 5)
    g.scale(0.6, 1.6, 0.5)
    const m = new THREE.Mesh(g, MANE)
    m.position.set(ox, oy, oz)
    m.rotation.y = ry
    root.add(m)
  }
  maneTuft(2.0, 3.55, 0.0, 0)
  maneTuft(1.75, 3.3, 0.05, 0.1)
  maneTuft(1.5, 3.1, 0.0, -0.05)
  maneTuft(1.2, 2.95, 0.0, 0.05)

  const tailGroup = new THREE.Group()
  tailGroup.name = 'tailGroup'
  tailGroup.position.set(-1.75, 1.9, 0)

  const makeTailSegment = (len: number, ox: number, oy: number, idx: number) => {
    const g = new THREE.SphereGeometry(0.12 - idx * 0.025, 6, 5)
    g.scale(0.7, len, 0.6)
    const m = new THREE.Mesh(g, MANE)
    m.position.set(ox, oy, 0)
    m.rotation.z = 0.15 * idx
    tailGroup.add(m)
  }
  makeTailSegment(1.0, -0.0, -0.2, 0)
  makeTailSegment(1.1, -0.12, -0.7, 1)
  makeTailSegment(1.2, -0.28, -1.25, 2)

  root.add(tailGroup)

  const legGroups: Record<string, LegPivot> = {}

  LEG_LAYOUT.forEach((cfg) => {
    const legRoot = new THREE.Group()
    legRoot.name = cfg.name
    legRoot.position.set(cfg.x, LEG_ROOT_Y, cfg.z)

    const upperGeo = capsuleGeom(0.16, 0.82, 8)
    const upper = new THREE.Mesh(upperGeo, COAT)
    upper.name = 'upper'
    upper.position.y = -0.41
    upper.castShadow = true
    legRoot.add(upper)

    const kneePivot = new THREE.Group()
    kneePivot.name = 'knee'
    kneePivot.position.y = -0.82

    const lowerGeo = capsuleGeom(0.12, 0.78, 8)
    const lower = new THREE.Mesh(lowerGeo, COAT_DARK)
    lower.name = 'lower'
    lower.position.y = -0.39
    lower.castShadow = true
    kneePivot.add(lower)

    const hoofGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.2, 8)
    const hoof = new THREE.Mesh(hoofGeo, HOOF)
    hoof.name = 'hoof'
    hoof.position.y = -0.88
    hoof.castShadow = true
    kneePivot.add(hoof)

    legRoot.add(kneePivot)
    root.add(legRoot)
    legGroups[cfg.name] = { root: legRoot, knee: kneePivot }
  })

  return { root, legGroups, headGroup, tailGroup }
}

function getGait(speed: number): GaitId {
  if (speed < GAIT_SPEED_WALK_MAX) return 'walk'
  if (speed < GAIT_SPEED_TROT_MAX) return 'trot'
  if (speed < GAIT_SPEED_CANTER_MAX) return 'canter'
  return 'gallop'
}

function gaitAmpScale(gait: GaitId): number {
  switch (gait) {
    case 'walk':
      return GAIT_AMP_WALK
    case 'trot':
      return GAIT_AMP_TROT
    case 'canter':
      return GAIT_AMP_CANTER
    default:
      return GAIT_AMP_GALLOP
  }
}

function bobAmpForGait(gait: GaitId): number {
  switch (gait) {
    case 'walk':
      return BOB_AMP_WALK
    case 'trot':
      return BOB_AMP_TROT
    case 'canter':
      return BOB_AMP_CANTER
    default:
      return BOB_AMP_GALLOP
  }
}

function rollAmpForGait(gait: GaitId): number {
  return gait === 'gallop' ? ROLL_AMP_GALLOP : gait === 'canter' ? ROLL_AMP_CANTER : 0.01
}

function nodAmpForGait(gait: GaitId): number {
  switch (gait) {
    case 'walk':
      return NOD_AMP_WALK
    case 'trot':
      return NOD_AMP_TROT
    default:
      return NOD_AMP_CANTER
  }
}

export function animateHorse(
  {
    root,
    legGroups,
    headGroup,
    tailGroup,
  }: {
    root: THREE.Group
    legGroups: Record<string, LegPivot>
    headGroup: THREE.Group
    tailGroup: THREE.Group
  },
  phase: number,
  speed: number,
): void {
  const gait = getGait(speed)
  const phases = GAIT_PHASES[gait]

  const legNames = ['legFL', 'legFR', 'legHL', 'legHR'] as const

  legNames.forEach((name, i) => {
    const leg = legGroups[name]
    if (!leg) return

    const legPhase = (phase + phases[i]!) % 1.0
    const swing = Math.sin(legPhase * Math.PI * 2)
    const lift = Math.max(0, Math.sin(legPhase * Math.PI))

    const ampScale = gaitAmpScale(gait)

    const isFront = i < 2

    leg.root.rotation.x = swing * ampScale * (isFront ? LEG_SWING_FRONT : LEG_SWING_HIND)

    leg.root.position.y = LEG_ROOT_Y + lift * ampScale * LEG_LIFT_Y_SCALE

    leg.knee.rotation.x = lift * ampScale * (isFront ? LEG_LIFT_FRONT : LEG_LIFT_HIND)
  })

  const bobAmp = bobAmpForGait(gait)
  const rollAmp = rollAmpForGait(gait)
  root.position.y = bobAmp * Math.sin(phase * Math.PI * 2 * BODY_BOB_FREQ_MULT)
  root.rotation.z = rollAmp * Math.sin(phase * Math.PI * 2)
  root.rotation.x = bobAmp * BODY_ROLL_X_SCALE * Math.sin(phase * Math.PI * 2 * BODY_BOB_FREQ_MULT + 0.5)

  const nodAmp = nodAmpForGait(gait)
  headGroup.rotation.x = nodAmp * Math.sin(phase * Math.PI * 2)

  const tailAmp = TAIL_AMP_BASE + (Math.min(speed, MAX_HORSE_SPEED_MPS) / MAX_HORSE_SPEED_MPS) * TAIL_AMP_SPEED_SCALE
  tailGroup.rotation.x = tailAmp * Math.sin(phase * Math.PI * 2 * TAIL_SWISH_FREQ + 0.5)
  tailGroup.rotation.z = TAIL_ROT_Z_BASE + tailAmp * TAIL_ROT_Z_SCALE * Math.abs(Math.sin(phase * Math.PI * 2))
}
