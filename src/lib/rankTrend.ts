import { formatSeriesValue } from './rankLabel.ts'

export type TrendDay = {
  iso: string
  isToday: boolean
}

export type TrendPoint = {
  index: number
  iso: string
  rank: number
  x: number
  y: number
  isToday: boolean
  isBest: boolean
}

export type TrendBox = {
  width: number
  height: number
  padX: number
  padY: number
}

/** ViewBox for the name popover. The SVG scales to the card. */
export const RANK_TREND_BOX: TrendBox = { width: 216, height: 72, padX: 8, padY: 10 }

export type RankTrendLayout = {
  segments: TrendPoint[][]
  best: TrendPoint | null
  today: TrendPoint | null
  width: number
  height: number
  /** Bottom of the plot, where the gradient ends. */
  baseline: number
}

type Row = {
  index: number
  iso: string
  isToday: boolean
  rank: number | null
}

function rowsOf(ranks: readonly (number | null)[], days: readonly TrendDay[]): Row[] {
  const count = Math.min(ranks.length, days.length)
  return Array.from({ length: count }, (_, index) => {
    const day = days[index]
    return {
      index,
      iso: day?.iso ?? '',
      isToday: day?.isToday ?? false,
      rank: ranks[index] ?? null,
    }
  })
}

/**
 * Sentence for the name cell and the popover.
 * "best 3, today 7". A lower number is the better rank.
 */
export function rankTrendSummary(ranks: readonly (number | null)[], days: readonly TrendDay[]): string {
  const rows = rowsOf(ranks, days)
  const present = rows.flatMap((row) => (row.rank === null ? [] : [row.rank]))
  if (present.length === 0) return 'No ranks in this window.'
  const best = Math.min(...present)
  const bestText = `best ${formatSeriesValue(best)}`
  const today = rows.find((row) => row.isToday)
  if (!today) return bestText
  if (today.rank === null) return `${bestText}, no rank today`
  return `${bestText}, today ${formatSeriesValue(today.rank)}`
}

function domain(min: number, max: number): { min: number; max: number } {
  const span = max - min
  const loosen = span === 0 ? 1 : span * 0.12
  return { min: min - loosen, max: max + loosen }
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Rank by day, oldest on the left. Missing days keep their slot and break the line.
 * A lower rank is better, so it maps to a smaller SVG y (higher on the chart).
 */
export function layoutRankTrend(
  ranks: readonly (number | null)[],
  days: readonly TrendDay[],
  box: TrendBox = RANK_TREND_BOX,
): RankTrendLayout {
  const rows = rowsOf(ranks, days)
  const present = rows.flatMap((row) => (row.rank === null ? [] : [row.rank]))
  const baseline = box.height - box.padY
  if (present.length === 0) {
    return { segments: [], best: null, today: null, width: box.width, height: box.height, baseline }
  }

  const min = Math.min(...present)
  const max = Math.max(...present)
  const scale = domain(min, max)
  const span = scale.max - scale.min
  const count = rows.length
  const innerW = box.width - box.padX * 2
  const innerH = box.height - box.padY * 2
  const xAt = (index: number) => (count <= 1 ? box.width / 2 : box.padX + (index / (count - 1)) * innerW)
  const yAt = (rank: number) => box.padY + ((rank - scale.min) / span) * innerH

  let bestMarked = false
  const points = rows.map((row) => {
    if (row.rank === null) return null
    const isBest = row.rank === min && !bestMarked
    if (isBest) bestMarked = true
    const point: TrendPoint = {
      index: row.index,
      iso: row.iso,
      rank: row.rank,
      x: round(xAt(row.index)),
      y: round(yAt(row.rank)),
      isToday: row.isToday,
      isBest,
    }
    return point
  })

  const segments: TrendPoint[][] = []
  let current: TrendPoint[] = []
  for (const point of points) {
    if (!point) {
      if (current.length > 0) segments.push(current)
      current = []
      continue
    }
    current.push(point)
  }
  if (current.length > 0) segments.push(current)

  const flat = segments.flat()
  return {
    segments,
    best: flat.find((point) => point.isBest) ?? null,
    today: flat.find((point) => point.isToday) ?? null,
    width: box.width,
    height: box.height,
    baseline,
  }
}

/** Straight segments. A curve would invent a rank between two days. */
export function trendLinePath(points: readonly { x: number; y: number }[]): string {
  if (points.length < 2) return ''
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ')
}

export function trendAreaPath(points: readonly { x: number; y: number }[], baseline: number): string {
  const line = trendLinePath(points)
  const first = points[0]
  const last = points[points.length - 1]
  if (!line || !first || !last) return ''
  return `${line} L${last.x} ${baseline} L${first.x} ${baseline} Z`
}

export type PopoverAnchor = {
  top: number
  bottom: number
  left: number
}

export type PopoverPlace = {
  top: number
  left: number
}

/** Prefer below the name. Flip above when the card would leave the viewport. */
export function placePopover(
  anchor: PopoverAnchor,
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 8,
  margin = 8,
): PopoverPlace {
  const maxLeft = viewport.width - panel.width - margin
  const left = Math.min(Math.max(anchor.left, margin), Math.max(margin, maxLeft))
  const below = anchor.bottom + gap
  const above = anchor.top - gap - panel.height
  const top = below + panel.height <= viewport.height - margin ? below : Math.max(margin, above)
  return { top: round(top), left: round(left) }
}
