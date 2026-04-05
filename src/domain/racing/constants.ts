export const TOTAL_POOL_HORSES = 20
export const HORSES_PER_ROUND = 10
export const ROUND_COUNT = 6

export const ROUND_DISTANCES_METERS: readonly number[] = [
  1200, 1400, 1600, 1800, 2000, 2200,
]

export const HORSE_COLOR_PALETTE: readonly string[] = [
  '#e74c3c', '#2ecc71', '#3498db', '#f39c12', '#9b59b6',
  '#1abc9c', '#e67e22', '#e91e63', '#00bcd4', '#ff5722',
  '#8e44ad', '#27ae60', '#2980b9', '#d35400', '#c0392b',
  '#16a085', '#f1c40f', '#e84393', '#0984e3', '#6c5ce7',
  '#fd79a8',
]

export function poolHorseLabel(poolIndex: number): string {
  return `horse${poolIndex + 1}`
}
