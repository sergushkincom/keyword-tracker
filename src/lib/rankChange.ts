import { formatSeriesValue } from './rankLabel.ts'

export type RankMove = {
  name: string
  from: number
  to: number
  /** Positive when the rank improved (a smaller number). */
  places: number
}

/** First ranked day in the window to the last. Days with no rank are skipped. */
export function rankMoves(rows: readonly { name: string; ranks: readonly (number | null)[] }[]): RankMove[] {
  const moves: RankMove[] = []
  for (const row of rows) {
    const present = row.ranks.filter((rank): rank is number => rank !== null)
    const from = present[0]
    const to = present[present.length - 1]
    if (from === undefined || to === undefined || present.length < 2) continue
    moves.push({ name: row.name, from, to, places: from - to })
  }
  return moves
}

function placeWord(places: number): string {
  return places === 1 ? 'place' : 'places'
}

function sideSentence(label: string, winners: readonly RankMove[], places: number, direction: 'better' | 'worse'): string {
  const names = winners
    .map((move) => `${move.name}, ${formatSeriesValue(move.from)} to ${formatSeriesValue(move.to)}`)
    .join('; ')
  return `${label}: ${names} (${places} ${placeWord(places)} ${direction}).`
}

export type RankExtremes = {
  gains: RankMove[]
  drops: RankMove[]
}

/** The moves the summary names: every keyword tied for the biggest gain or drop. */
export function rankExtremes(rows: readonly { name: string; ranks: readonly (number | null)[] }[]): RankExtremes {
  const moves = rankMoves(rows)
  const gains = moves.filter((move) => move.places > 0)
  const drops = moves.filter((move) => move.places < 0)
  const best = gains.length > 0 ? Math.max(...gains.map((move) => move.places)) : 0
  const worst = drops.length > 0 ? Math.min(...drops.map((move) => move.places)) : 0
  return {
    gains: gains.filter((move) => move.places === best),
    drops: drops.filter((move) => move.places === worst),
  }
}

export function rankChangeSummary(rows: readonly { name: string; ranks: readonly (number | null)[] }[]): string {
  const { gains, drops } = rankExtremes(rows)
  const parts: string[] = []
  const best = gains[0]
  const worst = drops[0]
  if (best) parts.push(sideSentence('Biggest gain', gains, best.places, 'better'))
  if (worst) parts.push(sideSentence('Biggest drop', drops, Math.abs(worst.places), 'worse'))
  if (parts.length === 0) return 'No rank changes in this window.'
  return parts.join(' ')
}
