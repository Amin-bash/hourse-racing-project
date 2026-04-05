<template>
  <div class="horse-scene" ref="containerRef">
    <canvas ref="canvasRef" class="three-canvas" />
  </div>
</template>

<script lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, defineComponent, inject } from 'vue'
import { useStore } from 'vuex'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import RacingHorse from '@/core/scene/RacingHorse'
import RaceTrack from '@/core/scene/RaceTrack'
import { PAD_COLORS } from '@/config/track'
import { raceProgressToWorldX } from '@/core/track/raceProgress'
import type { RootState } from '@/store/index'
import { paceDerivative, type PaceProfileId } from '@/domain/racing/pacing'
import { BROADCAST_FINISH_PROGRESS } from '@/config/racing/racePacing'
import { MAX_HORSE_SPEED_MPS } from '@/config/speed'
import { disposeLaneLabelSprite, createLaneNumberSprite } from '@/lib/three/laneNumberSprites'
import { laneHorseDisplayNumbers } from '@/domain/racing/poolSchedule'
import { createDustParticlePool, spawnDustParticle, updateDustParticles } from '@/lib/three/dustParticles'
import { updateHorseSceneCamera } from '@/lib/three/sceneCamera'
import type { TrackedHorseCtx } from '@/types/racing'
import { getTrackWidthForLanes } from '@/features/racing/utils/trackWidth'

const PEEK_MIN_SEC = 2
const PEEK_MAX_SEC = 3

export default defineComponent({
  name: 'HorseAnimation',
  components: {},

  props: {
    cameraModeModel: { type: String, default: 'leaders' },
  },
  emits: ['update:cameraModeModel'],

  setup(props, { emit }) {
    const store = useStore<RootState>()
    const trackedCtx = inject<TrackedHorseCtx | null>('trackedHorseCtx', null)
    const fallbackT = ref(-1)
    const fallbackA = ref('front')
    const fallbackM = ref(1.0)
    const trackedHorseId = trackedCtx?.trackedHorseId ?? fallbackT
    const trackedAngle = trackedCtx?.trackedAngle ?? fallbackA
    const currentHorseSpeedMult = trackedCtx?.currentHorseSpeedMult ?? fallbackM

    const cameraMode = computed(() => props.cameraModeModel)

    const containerRef = ref<HTMLDivElement | null>(null)
    const canvasRef = ref<HTMLCanvasElement | null>(null)
    const totalDistance = ref(0)
    const currentSpeed = computed(() => store.state.currentSpeed)
    const isRunning = computed(() => store.state.isRunning)
    const horseX = computed(() => store.state.horseX)
    const numHorses = computed(() => store.state.numHorses)
    const trackLength = computed(() => store.state.trackLength)
    const activeRoundColors = computed(() => store.state.racing.activeRoundColors)
    const horseProgress = computed(() => store.state.racing.horseProgress)
    const horseFinishTimes = computed(() => store.state.racing.horseFinishTimes)
    const sequenceRunning = computed(() => store.state.racing.sequenceRunning)
    const raceClock = computed(() => store.state.racing.raceClock)
    const horsePaceProfiles = computed(() => store.state.racing.horsePaceProfiles)
    const broadcastRace = computed(
      () =>
        sequenceRunning.value &&
        horseProgress.value.length === numHorses.value &&
        horseFinishTimes.value.length === numHorses.value,
    )

    let renderer: THREE.WebGLRenderer | undefined
    let scene: THREE.Scene | undefined
    let camera: THREE.PerspectiveCamera | undefined
    let animFrameId: number
    let orbitControls: OrbitControls | undefined
    let horses: RacingHorse[] = []
    let horseLaneLabels: THREE.Sprite[] = []
    let skyMesh: THREE.Mesh | undefined
    let dustParticles: THREE.Mesh[] = []
    const cameraAngle = { current: 0 }
    const cameraPeekRemaining = ref(0)

    let _prevIsRunning = false

    watch(
      () => props.cameraModeModel,
      (newMode, oldMode) => {
        if (newMode === 'leaders') {
          cameraPeekRemaining.value = 0
          return
        }
        if (newMode === oldMode) return
        cameraPeekRemaining.value = PEEK_MIN_SEC + Math.random() * (PEEK_MAX_SEC - PEEK_MIN_SEC)
      },
    )

    watch(trackedHorseId, (newId: number) => {
      if (newId !== -1 && horses[newId]) {
        currentHorseSpeedMult.value = horses[newId].speedMult
      }
    })

    watch(currentHorseSpeedMult, (val: number) => {
      if (trackedHorseId.value !== -1 && horses[trackedHorseId.value]) {
        horses[trackedHorseId.value].setSpeedMultiplier(val)
      }
    })

    let currentTrackWidth = 30
    let currentNumLanes = 20

    let loadedGLTF: { scene: THREE.Group; animations: THREE.AnimationClip[] } | null = null
    let raceTrack: RaceTrack | null = null

    const initThree = () => {
      const container = containerRef.value
      const canvas = canvasRef.value
      if (!container || !canvas) return
      const W = container.clientWidth
      const H = container.clientHeight

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
      renderer.setSize(W, H)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.32

      scene = new THREE.Scene()
      scene.background = new THREE.Color(0x5a8ec9)
      scene.fog = new THREE.FogExp2(0x5a8ec9, 0.002)

      camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 5200)
      camera.position.set(0, 3.2, 26)
      camera.lookAt(0, 1.35, 0)

      orbitControls = new OrbitControls(camera, renderer.domElement)
      orbitControls.enabled = false
      orbitControls.enableDamping = true
      orbitControls.dampingFactor = 0.09
      orbitControls.rotateSpeed = 0.65
      orbitControls.zoomSpeed = 0.75
      orbitControls.maxPolarAngle = Math.PI / 2 - 0.05

      scene.add(new THREE.AmbientLight(0xfff5e8, 0.58))

      const sun = new THREE.DirectionalLight(0xfff8e8, 3.5)
      sun.position.set(60, 80, 40)
      sun.castShadow = true
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.camera.left = -200
      sun.shadow.camera.right = 200
      sun.shadow.camera.top = 180
      sun.shadow.camera.bottom = -180
      sun.shadow.camera.far = 700
      sun.shadow.bias = -0.0008
      scene.add(sun)

      const fill = new THREE.DirectionalLight(0xa8c4f0, 0.95)
      fill.position.set(-50, 28, -30)
      scene.add(fill)
      scene.add(new THREE.HemisphereLight(0x8ec5ff, 0x5a8f3a, 0.72))

      const skyGeo = new THREE.SphereGeometry(600, 32, 16)
      skyMesh = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ color: 0x4a7fcb, side: THREE.BackSide }))
      scene.add(skyMesh)

      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(3000, 3000),
        new THREE.MeshStandardMaterial({ color: 0x5a8f32, roughness: 1 }),
      )
      grass.rotation.x = -Math.PI / 2
      grass.position.y = -0.02
      grass.receiveShadow = true
      scene.add(grass)

      dustParticles = createDustParticlePool(scene, 80)

      const loader = new GLTFLoader()
      loader.load('/Horse.glb', (gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] }) => {
        loadedGLTF = { scene: gltf.scene as THREE.Group, animations: gltf.animations }
        const baseMesh = gltf.scene
        baseMesh.scale.set(0.015, 0.015, 0.015)
        baseMesh.rotation.y = Math.PI / 2

        baseMesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true
            child.receiveShadow = true
            const mat = child.material as THREE.MeshStandardMaterial
            if (mat) {
              mat.roughness = 0.8
              mat.metalness = 0.1
            }
          }
        })

        rebuildTrackAndHorses(numHorses.value)
      })

      window.addEventListener('resize', onResize)
    }

    const rebuildTrackAndHorses = (count: number) => {
      const sc = scene
      if (!sc) return
      if (raceTrack) raceTrack.dispose()

      horseLaneLabels.forEach(disposeLaneLabelSprite)
      horseLaneLabels = []
      horses.forEach((h) => sc.remove(h.root))
      horses = []

      currentNumLanes = count
      currentTrackWidth = getTrackWidthForLanes(count)
      const TW = currentTrackWidth
      const NL = currentNumLanes
      const TL = trackLength.value

      raceTrack = new RaceTrack(sc)
      raceTrack.build({ numLanes: NL, trackWidth: TW, trackLength: TL })

      if (loadedGLTF) {
        const baseMesh = loadedGLTF.scene
        const customColors = activeRoundColors.value
        const displayNums = laneHorseDisplayNumbers(
          count,
          store.state.racing.schedule,
          store.state.racing.currentRoundIndex,
        )
        for (let i = 0; i < count; i++) {
          const mesh = SkeletonUtils.clone(baseMesh)

          const laneColor =
            customColors && customColors.length === count
              ? customColors[i]
              : PAD_COLORS[i % PAD_COLORS.length]
          mesh.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material) {
              const mat = (child.material as THREE.MeshStandardMaterial).clone()
              child.material = mat
              mat.color.set(laneColor)
            }
          })

          const root = new THREE.Group()
          root.add(mesh)
          sc.add(root)

          const mixer = new THREE.AnimationMixer(mesh)
          if (loadedGLTF.animations.length > 0) {
            const action = mixer.clipAction(loadedGLTF.animations[0])
            action.startAt(Math.random() * 2)
            action.play()
          }

          const laneZ = -TW / 2 + ((i + 0.5) / NL) * TW
          horses.push(new RacingHorse(root, mixer, i, laneZ))

          const labelNum = displayNums[i] ?? i + 1
          const labelSpr = createLaneNumberSprite(labelNum, laneColor)
          root.add(labelSpr)
          horseLaneLabels.push(labelSpr)

          raceTrack.addLaneMarkers(i, laneZ, TL, labelNum)
        }
      }
    }

    let lastTs: number | null = null

    const renderLoop = (ts: number) => {
      animFrameId = requestAnimationFrame(renderLoop)
      const canvasEl = canvasRef.value
      if (!renderer || !scene || !camera || !canvasEl) return

      const delta = lastTs != null ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016
      lastTs = ts

      const speed = Math.min(MAX_HORSE_SPEED_MPS, Math.max(0, currentSpeed.value))
      const TL = trackLength.value
      const hp = horseProgress.value
      const ft = horseFinishTimes.value
      const multi = broadcastRace.value && hp.length === horses.length && ft.length === horses.length
      const minRaceSec = TL > 0 ? TL / MAX_HORSE_SPEED_MPS + 2 : 30

      const showLaneLabels = (isRunning.value || sequenceRunning.value) && (multi || numHorses.value <= 12)

      if (horses.length > 0) {
        if (multi) {
          const leader = hp.reduce((a, b) => Math.max(a, b), 0)
          totalDistance.value = (leader / 100) * TL
        } else if (isRunning.value) {
          totalDistance.value += speed * delta
        }

        if (_prevIsRunning && !isRunning.value) {
          horses.forEach((h, i) => {
            let pct = horseX.value
            if (multi && hp.length > i) pct = hp[i]!
            if (pct < 98) h.startCoast(h.getLastAnimSpeed())
          })
        }
        _prevIsRunning = isRunning.value

        horseLaneLabels.forEach((spr) => {
          spr.visible = showLaneLabels
        })

        const raceT = raceClock.value
        const profiles = horsePaceProfiles.value

        horses.forEach((h, i) => {
          const pct = multi ? hp[i]! : horseX.value
          const worldX = raceProgressToWorldX(pct, TL)
          const T = Math.max(minRaceSec, ft[i] ?? minRaceSec)
          const prof = (profiles[i] ?? 'steady') as PaceProfileId
          const u = multi ? Math.min(1, raceT / Math.max(0.001, T)) : 0
          const deriv = multi ? paceDerivative(u, prof) : 1
          const mpsEquiv = multi ? (TL / Math.max(0.001, T)) * deriv : speed
          const animSpeed = multi ? Math.min(MAX_HORSE_SPEED_MPS, Math.max(2.2, mpsEquiv)) : speed
          const laneDone = multi && hp[i]! >= BROADCAST_FINISH_PROGRESS
          const createDust = h.update(delta, animSpeed, worldX, isRunning.value, {
            independentLaneProgress: multi,
            laneFinished: laneDone,
          })

          if (createDust) {
            spawnDustParticle(dustParticles, h.root.position)
          }
        })

      }

      updateDustParticles(dustParticles, delta)

      if (camera) {
        const followedLane = updateHorseSceneCamera({
          camera,
          horses,
          currentTrackWidth,
          trackLength: trackLength.value,
          currentSpeed: currentSpeed.value,
          cameraMode: cameraMode.value,
          horseProgress: horseProgress.value,
          horseFinishTimes: horseFinishTimes.value,
          trackedHorseId,
          trackedAngle,
          cameraPeekRemaining,
          cameraAngle,
          delta,
          emit,
        })

        if (cameraMode.value === 'jockey' && followedLane >= 0) {
          horseLaneLabels.forEach((spr, i) => {
            spr.visible = i !== followedLane && showLaneLabels
          })
        }
      }

      if (orbitControls && cameraMode.value === 'free') {
        orbitControls.update()
      }

      if (skyMesh) {
        const t = Math.min(1, Math.min(MAX_HORSE_SPEED_MPS, speed) / MAX_HORSE_SPEED_MPS)
        const skyMat = skyMesh.material as THREE.MeshBasicMaterial
        skyMat.color.setRGB(0.29 + t * 0.06, 0.5 - t * 0.07, 0.8 - t * 0.12)
        if (scene.fog) scene.fog.color.copy(skyMat.color)
      }

      renderer.setViewport(0, 0, canvasEl.clientWidth, canvasEl.clientHeight)
      renderer.setScissor(0, 0, canvasEl.clientWidth, canvasEl.clientHeight)
      renderer.setScissorTest(false)
      renderer.render(scene, camera)
    }

    const onResize = () => {
      if (!containerRef.value || !renderer || !camera) return
      const W = containerRef.value.clientWidth
      const H = containerRef.value.clientHeight
      renderer.setSize(W, H)
      camera.aspect = W / H
      camera.updateProjectionMatrix()
    }

    watch(
      () => props.cameraModeModel,
      (newMode: string) => {
        if (orbitControls) {
          orbitControls.enabled = newMode === 'free'
        }
      },
    )

    watch([numHorses, trackLength, activeRoundColors], () => {
      if (scene && loadedGLTF) {
        rebuildTrackAndHorses(numHorses.value)
      }
    })

    onMounted(() => {
      initThree()
      animFrameId = requestAnimationFrame(renderLoop)
    })

    onUnmounted(() => {
      cancelAnimationFrame(animFrameId)
      window.removeEventListener('resize', onResize)
      horseLaneLabels.forEach(disposeLaneLabelSprite)
      horseLaneLabels = []
      if (raceTrack) raceTrack.dispose()
      if (orbitControls) orbitControls.dispose()
      renderer?.dispose()
    })

    return {
      containerRef,
      canvasRef,
    }
  },
})
</script>

<style scoped>
.horse-scene {
  position: relative;
  width: 100%;
  height: min(62vh, 620px);
  min-height: 480px;
  border-radius: 16px;
  overflow: hidden;
  border: 2px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 12px 60px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.three-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
