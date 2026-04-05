export type LeaderboardRow = {
  lane: number
  rank: number
  name: string
  color: string
  progress: number
}

export type RoundRowState = 'complete' | 'live' | 'paused' | 'gap' | 'upcoming' | 'ready'
