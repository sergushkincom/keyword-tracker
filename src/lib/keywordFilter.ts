/** Case-insensitive match on the keyword name. An empty query keeps the full list. */
export function filterKeywordsByName<T extends { name: string }>(keywords: readonly T[], query: string): readonly T[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return keywords
  return keywords.filter((keyword) => keyword.name.toLowerCase().includes(needle))
}

export type KeywordNamePart = {
  text: string
  match: boolean
}

/** Pieces of `name` for the matched substring. An empty query is one unmarked piece. */
export function keywordNameParts(name: string, query: string): KeywordNamePart[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return [{ text: name, match: false }]
  const lower = name.toLowerCase()
  const parts: KeywordNamePart[] = []
  let cursor = 0
  let index = lower.indexOf(needle, cursor)
  while (index !== -1) {
    if (index > cursor) parts.push({ text: name.slice(cursor, index), match: false })
    parts.push({ text: name.slice(index, index + needle.length), match: true })
    cursor = index + needle.length
    index = lower.indexOf(needle, cursor)
  }
  if (cursor < name.length) parts.push({ text: name.slice(cursor), match: false })
  return parts.length > 0 ? parts : [{ text: name, match: false }]
}

export function emptyKeywordMessage(query: string, onlyChanged = false, searchMatched = false): string {
  const trimmed = query.trim()
  if (onlyChanged && searchMatched && trimmed) return `No changed keyword matches "${trimmed}"`
  if (onlyChanged && !trimmed) return 'No keyword changed in this period'
  return `No keyword matches "${trimmed}"`
}
