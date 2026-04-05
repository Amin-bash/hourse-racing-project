import * as THREE from 'three'
import type { DustParticleUserData } from '@/types/scene'

export function createDustParticlePool(scene: THREE.Scene, count = 80): THREE.Mesh[] {
  const dustParticles: THREE.Mesh[] = []
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.05 + Math.random() * 0.08, 4, 3),
      new THREE.MeshBasicMaterial({ color: 0xc8a96e, transparent: true, opacity: 0 }),
    )
    p.userData = {
      active: false,
      life: 0,
      maxLife: 0.4 + Math.random() * 0.5,
      vel: new THREE.Vector3(),
    } satisfies DustParticleUserData
    scene.add(p)
    dustParticles.push(p)
  }
  return dustParticles
}

export function spawnDustParticle(particles: THREE.Mesh[], pos: THREE.Vector3) {
  const p = particles.find((d) => !(d.userData as DustParticleUserData).active)
  if (!p) return
  const ud = p.userData as DustParticleUserData
  ud.active = true
  ud.life = 0
  p.position.set(pos.x - 0.5 - Math.random() * 0.8, 0.15 + Math.random() * 0.25, pos.z + (Math.random() - 0.5) * 0.6)
  ud.vel.set(-1.2 - Math.random() * 1.5, 0.4 + Math.random() * 1.2, (Math.random() - 0.5) * 0.4)
  ;(p.material as THREE.MeshBasicMaterial).opacity = 0.45
}

export function updateDustParticles(particles: THREE.Mesh[], delta: number) {
  particles.forEach((p) => {
    const ud = p.userData as DustParticleUserData
    if (!ud.active) return
    ud.life += delta
    const t = ud.life / ud.maxLife
    const mat = p.material as THREE.MeshBasicMaterial
    if (t >= 1) {
      ud.active = false
      mat.opacity = 0
      return
    }
    p.position.addScaledVector(ud.vel, delta)
    ud.vel.y -= 2 * delta
    mat.opacity = 0.4 * (1 - t * t)
  })
}
