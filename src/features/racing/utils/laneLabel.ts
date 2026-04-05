export function focusLaneLabel(
  laneLabels: unknown,
  numHorses: number,
  laneIndex: number,
): string {
  const labels = laneLabels
  if (Array.isArray(labels) && labels.length === numHorses && labels[laneIndex]) {
    return String(labels[laneIndex])
  }
  return `Horse ${laneIndex + 1}`
}
