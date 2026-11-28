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

export function rankChangeSummary(rows: readonly { name: string; ranks: readonly (number | null)[] }[]): string {
  const moves = rankMoves(rows)
  const gains = moves.filter((move) => move.places > 0)
  const drops = moves.filter((move) => move.places < 0)
  const parts: string[] = []
  if (gains.length > 0) {
    const best = Math.max(...gains.map((move) => move.places))
    parts.push(sideSentence('Biggest gain', gains.filter((move) => move.places === best), best, 'better'))
  }
  if (drops.length > 0) {
    const worst = Math.min(...drops.map((move) => move.places))
    parts.push(sideSentence('Biggest drop', drops.filter((move) => move.places === worst), Math.abs(worst), 'worse'))
  }
  if (parts.length === 0) return 'No rank changes in this window.'
  return parts.join(' ')
}
