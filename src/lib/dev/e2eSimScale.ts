export function readE2eSimScale(): number {
  if (!import.meta.env.DEV) return 1
  try {
    const raw = new URLSearchParams(window.location.search).get('e2eSimScale')
    if (raw == null || raw === '') return 1
    const n = Number(raw)
    if (!Number.isFinite(n) || n < 1) return 1
    return Math.min(100, n)
  } catch {
    return 1
  }
}
