import type { PoolHorse, ScheduleRound } from '@/types/racing'
import type { RoundRowState } from '@/types/racing'

export function formatResultLine(line: string | undefined): string {
  if (!line) return ''
  const colon = line.indexOf(':')
  if (colon === -1) return line
  return line.slice(colon + 1).trim()
}

export function formatRunnerSummary(
  roundIndex: number,
  schedule: ScheduleRound[] | null | undefined,
  pool: PoolHorse[],
  poolHorseLabel: (i: number) => string,
): string {
  if (!schedule || !pool.length) return ''
  const round = schedule[roundIndex]
  if (!round?.participantIndices?.length) return ''
  const names = round.participantIndices.map((i: number) => pool[i]?.name ?? poolHorseLabel(i))
  if (names.length <= 3) return names.join(' · ')
  return `${names.slice(0, 2).join(' · ')} · +${names.length - 2} more`
}

export type RoundRowStateContext = {
  roundIndex: number
  schedule: ScheduleRound[] | null | undefined
  results: string[]
  sequenceRunning: boolean
  currentRoundIndex: number
  isRunning: boolean
  horseProgress: number[]
  broadcastFinishProgress: number
}

export function computeRoundRowState(ctx: RoundRowStateContext): RoundRowState {
  const sch = ctx.schedule
  if (!sch?.length) return 'upcoming'

  if (ctx.roundIndex < ctx.results.length) return 'complete'

  if (!ctx.sequenceRunning) {
    return ctx.results.length === 0 ? 'ready' : 'upcoming'
  }

  const cur = ctx.currentRoundIndex
  if (ctx.roundIndex === cur) {
    if (ctx.isRunning) return 'live'
    const hp = ctx.horseProgress
    if (
      hp.length &&
      hp.some((p) => p > 0.05 && p < ctx.broadcastFinishProgress - 0.2)
    ) {
      return 'paused'
    }
    return 'gap'
  }
  if (ctx.roundIndex > cur) return 'upcoming'
  return 'complete'
}

export function roundRowClass(state: RoundRowState): string {
  return `state-${state}`
}

export function roundBadgeLabel(state: RoundRowState): string {
  switch (state) {
    case 'complete':
      return 'Done'
    case 'live':
      return 'Live'
    case 'paused':
      return 'Paused'
    case 'gap':
      return 'Next'
    case 'ready':
      return 'Ready'
    case 'upcoming':
      return 'Later'
    default:
      return '—'
  }
}

export function roundBadgeClass(state: RoundRowState): string {
  if (state === 'upcoming') return 'badge-upcoming'
  return `badge-${state}`
}
