import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  AXIS,
  DISPLAY_AXIS,
  axisForDays,
  barSegments,
  displayAxisFor,
  olderValues,
  periodById,
  periodFromSearch,
  periodLabel,
  recentValues,
  timeframeLabel,
} from './dates.ts'

describe('axisForDays', () => {
  it('keeps 4–24 September when the window is the full series', () => {
    const axis = axisForDays(21)
    assert.equal(axis.length, 21)
    assert.equal(axis[0]?.iso, '2026-09-04')
    assert.equal(axis[20]?.iso, '2026-09-24')
    assert.deepEqual(axis, AXIS)
  })

  it('keeps only the newest seven days', () => {
    const axis = axisForDays(7)
    assert.deepEqual(
      axis.map((day) => day.iso),
      ['2026-09-18', '2026-09-19', '2026-09-20', '2026-09-21', '2026-09-22', '2026-09-23', '2026-09-24'],
    )
  })
})

describe('display axis prefix', () => {
  it('keeps a shorter window as the left side of the full axis', () => {
    assert.deepEqual(displayAxisFor(axisForDays(7)), DISPLAY_AXIS.slice(0, 7))
    assert.deepEqual(displayAxisFor(axisForDays(14)), DISPLAY_AXIS.slice(0, 14))
    assert.deepEqual(displayAxisFor(axisForDays(21)), DISPLAY_AXIS)
  })
})

describe('periodFromSearch', () => {
  it('reads the three window ids', () => {
    assert.equal(periodFromSearch('?period=7d'), '7d')
    assert.equal(periodFromSearch('?period=14d'), '14d')
    assert.equal(periodFromSearch('period=21d'), '21d')
    assert.equal(periodFromSearch('?foo=1&period=14d'), '14d')
  })

  it('falls back to three weeks when the value is missing or invalid', () => {
    assert.equal(periodFromSearch(''), '21d')
    assert.equal(periodFromSearch('?q=shampoo'), '21d')
    assert.equal(periodFromSearch('?period='), '21d')
    assert.equal(periodFromSearch('?period=7'), '21d')
    assert.equal(periodFromSearch('?period=7D'), '21d')
    assert.equal(periodFromSearch('?period=3w'), '21d')
    assert.equal(periodFromSearch('?period=nope'), '21d')
  })
})

describe('periodLabel', () => {
  it('names the default window the way the date field does', () => {
    assert.equal(periodLabel(periodById('21d')), 'Last 3w · Sep 4 – Sep 24')
  })

  it('names the short windows from the same end date', () => {
    assert.equal(periodLabel(periodById('14d')), 'Last 2w · Sep 11 – Sep 24')
    assert.equal(periodLabel(periodById('7d')), 'Last 7d · Sep 18 – Sep 24')
  })
})

describe('timeframeLabel', () => {
  it('follows the three date windows', () => {
    assert.equal(timeframeLabel(periodById('7d').days), '1 week')
    assert.equal(timeframeLabel(periodById('14d').days), '2 weeks')
    assert.equal(timeframeLabel(periodById('21d').days), '3 weeks')
  })
})

describe('olderValues', () => {
  it('keeps the days that sit to the right of a shorter window', () => {
    assert.deepEqual(olderValues([1, 2, 3, 4, 5], 3), [1, 2])
  })

  it('is empty when the window covers the series', () => {
    assert.deepEqual(olderValues([1, 2], 7), [])
  })
})

describe('recentValues', () => {
  it('drops the older days and keeps the tail aligned with the axis', () => {
    assert.deepEqual(recentValues([1, 2, 3, 4, 5], 3), [3, 4, 5])
  })

  it('returns the whole series when the window is longer', () => {
    assert.deepEqual(recentValues([1, 2], 7), [1, 2])
  })
})

describe('barSegments', () => {
  it('clips an event that starts before the window and ends inside it', () => {
    const display = displayAxisFor(axisForDays(14))
    const segments = barSegments('2026-09-05', '2026-09-11', display)
    const bar = segments.find((segment) => segment.kind === 'bar')
    assert.ok(bar)
    assert.equal(bar.length, 1)
    assert.equal(display[bar.startIndex]?.iso, '2026-09-11')
  })

  it('turns an event that ends before the window into an empty span', () => {
    const display = displayAxisFor(axisForDays(7))
    assert.deepEqual(barSegments('2026-09-05', '2026-09-11', display), [{ kind: 'empty', startIndex: 0, length: 7 }])
  })

  it('keeps a seven-day event intact on the full axis', () => {
    const display = displayAxisFor(AXIS)
    const segments = barSegments('2026-09-05', '2026-09-11', display)
    const bar = segments.find((segment) => segment.kind === 'bar')
    assert.equal(bar?.length, 7)
    const covered = segments.reduce((sum, segment) => sum + segment.length, 0)
    assert.equal(covered, 21)
  })
})
