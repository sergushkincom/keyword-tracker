import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS } from '../data/keywords.ts'
import { axisForDays, displayAxisFor, recentValues } from './dates.ts'
import {
  layoutRankTrend,
  placePopover,
  rankTrendSummary,
  trendAreaPath,
  trendLinePath,
  type TrendDay,
} from './rankTrend.ts'

function days(flags: readonly boolean[], start = 22): TrendDay[] {
  return flags.map((isToday, index) => ({
    iso: `2026-09-${String(start + index).padStart(2, '0')}`,
    isToday,
  }))
}

function windowSeries(id: string, count: number) {
  const keyword = KEYWORDS.find((item) => item.id === id)
  assert.ok(keyword)
  const axis = [...displayAxisFor(axisForDays(count))].reverse()
  return {
    ranks: recentValues(keyword.ranks, count),
    days: axis.map((day) => ({ iso: day.iso, isToday: day.isToday })),
  }
}

describe('rankTrendSummary', () => {
  it('names the best rank and today', () => {
    assert.equal(rankTrendSummary([3, 4, 7], days([false, false, true])), 'best 3, today 7')
  })

  it('uses the lowest number as best, including a tie', () => {
    assert.equal(rankTrendSummary([8, 3, 3, 5], days([false, false, false, true])), 'best 3, today 5')
  })

  it('says when today has no rank', () => {
    assert.equal(rankTrendSummary([3, null], days([false, true])), 'best 3, no rank today')
  })

  it('omits today when the series does not include it', () => {
    assert.equal(rankTrendSummary([4, 2], days([false, false])), 'best 2')
  })

  it('says so when the window has no ranks', () => {
    assert.equal(rankTrendSummary([null, null], days([false, true])), 'No ranks in this window.')
  })

  it('follows the ranks on screen', () => {
    const shampoo = windowSeries('shampoo', 21)
    assert.equal(rankTrendSummary(shampoo.ranks, shampoo.days), 'best 3, today 71')
    const ordinaryWeek = windowSeries('the-ordinary', 7)
    assert.equal(rankTrendSummary(ordinaryWeek.ranks, ordinaryWeek.days), 'best 3, today 3')
    const ordinaryFull = windowSeries('the-ordinary', 21)
    assert.equal(rankTrendSummary(ordinaryFull.ranks, ordinaryFull.days), 'best 2, today 3')
  })
})

describe('layoutRankTrend', () => {
  const box = { width: 100, height: 40, padX: 10, padY: 8 }

  it('puts a better rank higher than a worse one', () => {
    const layout = layoutRankTrend([10, 1], days([false, true], 23), box)
    const [worse, better] = layout.segments[0] ?? []
    assert.ok(worse && better)
    assert.ok(better.y < worse.y)
    assert.equal(better.isToday, true)
    assert.equal(better.isBest, true)
    assert.equal(layout.best?.index, 1)
    assert.equal(layout.today?.rank, 1)
  })

  it('keeps a missing day as a gap and still spaces the days', () => {
    const layout = layoutRankTrend([1, null, 5], days([false, false, true], 22), box)
    assert.equal(layout.segments.length, 2)
    const left = layout.segments[0]?.[0]
    const right = layout.segments[1]?.[0]
    assert.ok(left && right)
    assert.ok(right.x > left.x)
    assert.ok(left.y < right.y)
    assert.equal(layout.best?.index, 0)
    assert.equal(layout.today?.index, 2)
  })

  it('marks the earliest day that reached the best rank', () => {
    const layout = layoutRankTrend([4, 2, 2], days([false, false, true], 22), box)
    assert.equal(layout.best?.index, 1)
    assert.equal(layout.segments[0]?.[2]?.isBest, false)
    assert.equal(layout.today?.isBest, false)
  })

  it('draws a flat series across the middle', () => {
    const layout = layoutRankTrend([6, 6], days([false, true], 23), box)
    const [left, right] = layout.segments[0] ?? []
    assert.ok(left && right)
    assert.equal(left.y, right.y)
    assert.ok(left.y > box.padY)
    assert.ok(left.y < box.height - box.padY)
  })

  it('returns nothing to draw when every day is empty', () => {
    const layout = layoutRankTrend([null, null], days([false, true]), box)
    assert.deepEqual(layout.segments, [])
    assert.equal(layout.best, null)
    assert.equal(layout.today, null)
  })

  it('splits a keyword that has empty days', () => {
    const series = windowSeries('retinol-serum', 21)
    const layout = layoutRankTrend(series.ranks, series.days)
    assert.equal(layout.segments.length, 3)
    assert.equal(layout.best?.rank, 21)
    assert.equal(layout.today?.rank, 21)
  })
})

describe('trend paths', () => {
  it('draws a line and a closed area under it', () => {
    const points = [
      { x: 0, y: 10 },
      { x: 20, y: 4 },
    ]
    assert.equal(trendLinePath(points), 'M0 10 L20 4')
    assert.equal(trendAreaPath(points, 30), 'M0 10 L20 4 L20 30 L0 30 Z')
  })

  it('does not draw a line through a single day', () => {
    assert.equal(trendLinePath([{ x: 1, y: 1 }]), '')
    assert.equal(trendAreaPath([{ x: 1, y: 1 }], 10), '')
  })
})

describe('placePopover', () => {
  const panel = { width: 240, height: 160 }
  const viewport = { width: 800, height: 600 }

  it('opens below the name', () => {
    assert.deepEqual(placePopover({ top: 100, bottom: 136, left: 40 }, panel, viewport), { top: 144, left: 40 })
  })

  it('flips above the name when the card would leave the viewport', () => {
    assert.deepEqual(placePopover({ top: 520, bottom: 556, left: 40 }, panel, viewport), { top: 352, left: 40 })
  })

  it('shifts left when the name is near the right edge', () => {
    const placed = placePopover({ top: 100, bottom: 136, left: 700 }, panel, viewport)
    assert.equal(placed.left, 552)
    assert.equal(placed.top, 144)
  })
})
