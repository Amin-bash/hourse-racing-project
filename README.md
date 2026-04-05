# Horse racing simulation (Vue + Three.js)

Interactive racing meet: build a multi-round schedule, run a broadcast, and view horses on a 3D track with camera modes and lane tracking.

## Scripts

| Command | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm run test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) |

## Tests and project layout

Configuration for unit tests lives at the **repository root** (`vitest.config.ts`). That is normal for Vite projects: one config file next to `package.json`, while **test sources** live under dedicated folders:

- **`tests/unit/`** — Vitest specs (`*.test.ts`). Keeps unit tests out of `src/` and matches the `include` pattern in `vitest.config.ts`.
- **`e2e/`** — Playwright specs against the running app.

You could colocate tests as `src/**/*.spec.ts` instead, but a top-level `tests/` (plus root config) is a common, clear split: implementation in `src/`, automated checks in `tests/` and `e2e/`. No change is required unless you prefer colocation.

## Horse motion algorithm (`src/domain/horse/Horse.ts`)

The **`Horse`** class is the domain simulation for a single runner: **target speed**, **acceleration limits**, **stamina**, **terrain multipliers**, and **distance travelled**. It is **not** the Three.js mesh (`RacingHorse` in `src/core/scene/RacingHorse.ts` is only for visuals).

**Where it runs:** During a broadcast round, the Vuex tick (`src/store/instance.ts`) keeps one `Horse` per starter in `activeBroadcastHorses`. Each frame it calls `setTerrain`, `setTargetSpeed`, and `update(simDelta)`, then commits `getState()` into `racing.horseSimStates`. Horses are created with `createHorse(name, poolHorse.speedConfig)` when the round begins.

---

### Default configuration (`src/config/horse/horseModel.ts`)

Merged with any per-horse overrides from `HorseSpeedConfig`:

| Field | Default | Role |
|--------|---------|------|
| `maxSpeed` | `18` | Ceiling for internal `_speed` after variation (see below). |
| `minSpeed` | `0` | Floor for speed and exhaustion fallback target. |
| `acceleration` | `4` | Units per second `_speed` increases toward `_targetSpeed`. |
| `deceleration` | `6` | Units per second `_speed` decreases toward `_targetSpeed`. |
| `staminaMax` | `100` | Upper bound for stamina. |
| `staminaDrainRate` | `8` | Base drain per second at full `speedRatio` (see `update`). |
| `staminaRecoveryRate` | `5` | Stamina per second recovered when nearly stopped. |
| `exhaustionThreshold` | `15` | If `stamina` is at or below this, `_targetSpeed` is forced to `minSpeed`. |
| `speedVariation` | `0.1` | Random ±10% scale on `maxSpeed` at construction. |

**Default terrain multipliers** (`DEFAULT_TERRAIN_AFFINITY`): `track` 1.0, `grass` 0.92, `sand` 0.8, `mud` 0.65. They scale both **effective max speed** and **effective speed** used for distance.

---

### 1. Construction

1. Build `cfg = { ...DEFAULT_HORSE_SPEED_CONFIG, ...config }`.
2. Draw `variation` uniformly in `[-speedVariation, +speedVariation]` and set  
   `baseMaxSpeed = cfg.maxSpeed`,  
   `maxSpeed = cfg.maxSpeed * (1 + variation)`  
   Example: `maxSpeed = 18`, `speedVariation = 0.1` → `maxSpeed` is in **[16.2, 19.8]**.
3. Copy numeric limits and stamina parameters from `cfg`.
4. Merge `terrainAffinity` with defaults (per-terrain overrides allowed).
5. Initialize: `_speed = minSpeed`, `_stamina = staminaMax`, `_terrain = 'track'`, `_distance = 0`, `_targetSpeed = minSpeed`.

---

### 2. `setTargetSpeed(speed)`

Caps the requested speed by **terrain-adjusted** maximum:

```text
cap = maxSpeed * terrainAffinity[currentTerrain]
_targetSpeed = clamp(speed, minSpeed, cap)
```

So the same numeric target means different ceilings on mud vs track.

---

### 3. `setTerrain(terrain)`

Stores the active `TerrainType` for multiplier lookups on the next `update`.

---

### 4. `update(dt)` — core loop

**Step A — Exhaustion**  
If `stamina <= exhaustionThreshold`, set `_targetSpeed = minSpeed` (horse is forced to ease off regardless of external target).

**Step B — Chase target speed**  
Piecewise linear integration:

```text
if _speed < _targetSpeed:
  _speed += acceleration * dt
  _speed = min(_speed, _targetSpeed)
else if _speed > _targetSpeed:
  _speed -= deceleration * dt
  _speed = max(_speed, _targetSpeed)
```

Then clamp: `_speed = clamp(_speed, minSpeed, maxSpeed)`.

**Example:** `_speed = 10`, `_targetSpeed = 18`, `acceleration = 4`, `dt = 0.25`  
→ `_speed += 1` → **11** (still below target, next frame continues).

**Step C — Stamina**  
Define “moving” as `_speed > minSpeed + 0.01`.

```text
speedRatio = (_speed - minSpeed) / (maxSpeed - minSpeed || 1)   // 0 .. 1 when in range

if moving:
  stamina -= staminaDrainRate * speedRatio * dt
else:
  stamina += staminaRecoveryRate * dt

stamina = clamp(stamina, 0, staminaMax)
```

**Example:** `minSpeed = 0`, `maxSpeed = 18`, `_speed = 9` → `speedRatio = 0.5`.  
With `staminaDrainRate = 8` and `dt = 0.5`, drain that frame = `8 * 0.5 * 0.5 = 2` stamina points.

**Step D — Distance**  
Accumulate distance using **terrain-effective** speed (not raw `_speed` alone):

```text
distance += (_speed * terrainAffinity[currentTerrain]) * dt
```

So `_effectiveSpeed()` in code is `_speed * terrainMultiplier`.

---

### 5. `getState()`

Returns a snapshot for the UI / store:

- `speed` — effective speed (includes terrain): `_speed * terrainMultiplier`
- `rawSpeed` — internal `_speed`
- `stamina`, `isExhausted` (`stamina <= exhaustionThreshold`)
- `terrain`, `distanceTravelled`

---

### 6. Store integration (broadcast tick)

Each simulation step, for each active `Horse` *i*:

1. `setTerrain` for the current round’s surface.
2. Compute mean effective speed of the field from the pool; set  
   `scale = poolHorse.effectiveSpeeds[terrain] / effMean` (or `1` if mean is 0).
3. `setTargetSpeed(min(MAX_HORSE_SPEED_MPS, max(0, globalCurrentSpeed * scale)))` so pack pace modulates per-runner ability.
4. `update(simDelta)`.

**Note:** On-screen **race positions** for the 3D track still come from the separate **pace / finish-time** model in the same tick (`horseProgress`, `raceClock`, `T_i`, etc.). The `Horse` class models **continuous speed, stamina, and distance** for telemetry and state; it does not replace that pacing math.

---

### Related (visual layer only)

`src/core/scene/RacingHorse.ts` moves the GLTF mesh, animation mixer, wobble, coast, and dust. It follows store-driven **progress %**, not the `Horse` class’s internal `_distance` directly.
