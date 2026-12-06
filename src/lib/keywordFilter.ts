/** Case-insensitive match on the keyword name. An empty query keeps the full list. */
export function filterKeywordsByName<T extends { name: string }>(keywords: readonly T[], query: string): readonly T[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return keywords
  return keywords.filter((keyword) => keyword.name.toLowerCase().includes(needle))
}
