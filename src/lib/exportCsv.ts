import { averageRank, type Keyword } from '../data/keywords.ts'
import { recentValues, type DayColumn } from './dates.ts'

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

/** The rows and days on screen: filtered keywords, newest day first. A day with no rank is an empty cell. */
export function keywordsCsv(keywords: readonly Keyword[], displayAxis: readonly DayColumn[]): string {
  const header = ['Keyword', 'Labels', 'Average rank', ...displayAxis.map((day) => day.iso)]
  const rows = keywords.map((keyword) => {
    const ranks = recentValues(keyword.ranks, displayAxis.length)
    const newestFirst = [...ranks].reverse().map((rank) => (rank === null ? '' : String(rank)))
    const average = averageRank(ranks)
    return [keyword.name, keyword.labels.join(', '), /\d/.test(average) ? average : '', ...newestFirst]
  })
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function csvFileName(displayAxis: readonly DayColumn[]): string {
  const newest = displayAxis[0]?.iso ?? ''
  const oldest = displayAxis[displayAxis.length - 1]?.iso ?? ''
  return `keyword-ranks_${oldest}_${newest}.csv`
}

export function downloadCsv(csv: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Some browsers read the blob after click() returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
