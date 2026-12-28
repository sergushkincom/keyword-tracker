import { KEYWORDS, type Keyword } from '../data/keywords.ts'

export const MAX_KEYWORD_LENGTH = 80

/** The labels the seeded keywords use, each once. */
export const KEYWORD_LABELS: readonly string[] = [...new Set(KEYWORDS.flatMap((keyword) => keyword.labels))]

/** Extra spaces and capitals do not make a different search term. */
export function normalizeKeywordName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function isTrackedKeyword(name: string, keywords: readonly Pick<Keyword, 'name'>[]): boolean {
  const wanted = normalizeKeywordName(name)
  return wanted !== '' && keywords.some((keyword) => normalizeKeywordName(keyword.name) === wanted)
}

/** A new keyword has no history. Every day stays empty, and no rank is made up. */
export function createKeyword(name: string, labels: readonly string[]): Keyword {
  return {
    id: `added-${crypto.randomUUID()}`,
    name: normalizeKeywordName(name),
    labels: [...labels],
    ranks: KEYWORDS[0].ranks.map(() => null),
  }
}
