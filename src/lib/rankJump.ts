import type { Run } from './runs.ts'

/** A move of this many places, or more, is marked on the cell. */
export const SHARP_JUMP = 3

export type RankJump = {
  /** Positive when the rank improved (a smaller number). */
  places: number
}

/** True when two ranked days in the window do not share a rank. Missing days are ignored. */
export function keywordMoved(ranks: readonly (number | null)[]): boolean {
  let seen: number | undefined
  for (const rank of ranks) {
    if (rank === null) continue
    if (seen === undefined) {
      seen = rank
      continue
    }
    if (rank !== seen) return true
  }
  return false
}

export function filterChangedKeywords<T extends { ranks: readonly (number | null)[] }>(
  keywords: readonly T[],
  days: number,
): T[] {
  return keywords.filter((keyword) => {
    const window = days >= keyword.ranks.length ? keyword.ranks : keyword.ranks.slice(keyword.ranks.length - days)
    return keywordMoved(window)
  })
}

/**
 * Jump onto this newest-first run from the previous ranked run to its right.
 * Hatch runs are skipped. A move smaller than `SHARP_JUMP` is not a jump.
 */
export function jumpOntoRun(runs: readonly Run[], runIndex: number): RankJump | null {
  const run = runs[runIndex]
  if (!run || run.value === null) return null
  for (let index = runIndex + 1; index < runs.length; index++) {
    const older = runs[index]
    if (!older || older.value === null) continue
    const places = older.value - run.value
    if (Math.abs(places) < SHARP_JUMP) return null
    return { places }
  }
  return null
}

export function jumpPhrase(places: number): string {
  const count = Math.abs(places)
  const word = count === 1 ? 'place' : 'places'
  return places > 0 ? `up ${count} ${word}` : `down ${count} ${word}`
}
