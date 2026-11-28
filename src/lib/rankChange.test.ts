import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS } from '../data/keywords.ts'
import { recentValues } from './dates.ts'
import { rankChangeSummary, rankExtremes } from './rankChange.ts'

describe('rankChangeSummary', () => {
  it('names the biggest gain and the biggest drop over the full series', () => {
    const summary = rankChangeSummary(KEYWORDS.map((keyword) => ({ name: keyword.name, ranks: keyword.ranks })))
    assert.equal(
      summary,
      'Biggest gain: retinol serum, 28 to 21 (7 places better). Biggest drop: shampoo, 6 to 71 (65 places worse).',
    )
  })

  it('follows the days that are on screen', () => {
    const summary = rankChangeSummary(
      KEYWORDS.map((keyword) => ({ name: keyword.name, ranks: recentValues(keyword.ranks, 7) })),
    )
    assert.equal(
      summary,
      'Biggest gain: retinol serum, 30 to 21 (9 places better). Biggest drop: shampoo, 3 to 71 (68 places worse).',
    )
  })

  it('uses the first and last day that have a rank', () => {
    assert.equal(
      rankChangeSummary([{ name: 'vitamin c', ranks: [null, 8, null, 5, null] }]),
      'Biggest gain: vitamin c, 8 to 5 (3 places better).',
    )
  })

  it('lists every keyword that shares the biggest move', () => {
    assert.equal(
      rankChangeSummary([
        { name: 'skin care', ranks: [21, 20] },
        { name: 'niacinamide', ranks: [8, 7] },
        { name: 'beauty', ranks: [10, 12] },
      ]),
      'Biggest gain: skin care, 21 to 20; niacinamide, 8 to 7 (1 place better). Biggest drop: beauty, 10 to 12 (2 places worse).',
    )
  })

  it('names the same keywords the row highlight uses', () => {
    const named = (days: number) => {
      const rows = KEYWORDS.map((keyword) => ({ name: keyword.name, ranks: recentValues(keyword.ranks, days) }))
      const { gains, drops } = rankExtremes(rows)
      return {
        summary: rankChangeSummary(rows),
        gains: gains.map((move) => move.name),
        drops: drops.map((move) => move.name),
      }
    }
    assert.deepEqual(named(21), {
      summary: 'Biggest gain: retinol serum, 28 to 21 (7 places better). Biggest drop: shampoo, 6 to 71 (65 places worse).',
      gains: ['retinol serum'],
      drops: ['shampoo'],
    })
    assert.deepEqual(named(14), {
      summary:
        'Biggest gain: retinol serum, 24 to 21; niacinamide, 10 to 7 (3 places better). Biggest drop: shampoo, 3 to 71 (68 places worse).',
      gains: ['retinol serum', 'niacinamide'],
      drops: ['shampoo'],
    })
    assert.deepEqual(named(7), {
      summary: 'Biggest gain: retinol serum, 30 to 21 (9 places better). Biggest drop: shampoo, 3 to 71 (68 places worse).',
      gains: ['retinol serum'],
      drops: ['shampoo'],
    })
  })

  it('says so when nothing moved', () => {
    assert.equal(
      rankChangeSummary([
        { name: 'beauty', ranks: [4, null, 4] },
        { name: 'shampoo', ranks: [null, 6] },
      ]),
      'No rank changes in this window.',
    )
  })
})
