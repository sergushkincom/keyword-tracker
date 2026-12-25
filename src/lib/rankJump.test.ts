import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS } from '../data/keywords.ts'
import { recentValues } from './dates.ts'
import { displayOrder, toRuns } from './runs.ts'
import { filterChangedKeywords, jumpOntoRun, jumpPhrase, keywordMoved } from './rankJump.ts'

describe('keywordMoved', () => {
  it('is false when every ranked day shares a rank', () => {
    assert.equal(keywordMoved([8, 8, 8]), false)
    assert.equal(keywordMoved([8, null, 8]), false)
    assert.equal(keywordMoved([null, 4]), false)
    assert.equal(keywordMoved([null, null]), false)
  })

  it('is true when a ranked day differs from another', () => {
    assert.equal(keywordMoved([8, 8, 7]), true)
    assert.equal(keywordMoved([8, null, 5]), true)
  })
})

describe('filterChangedKeywords', () => {
  it('keeps a keyword whose rank moved inside the window', () => {
    const kept = filterChangedKeywords(
      [
        { name: 'flat', ranks: [4, 4, 4, 4] },
        { name: 'moved', ranks: [4, 4, 6, 6] },
      ],
      4,
    )
    assert.deepEqual(
      kept.map((row) => row.name),
      ['moved'],
    )
  })

  it('follows the days that are on screen', () => {
    const rows = [
      { name: 'early', ranks: [3, 9, 9, 9] },
      { name: 'late', ranks: [5, 5, 5, 8] },
    ]
    assert.deepEqual(
      filterChangedKeywords(rows, 2).map((row) => row.name),
      ['late'],
    )
    assert.deepEqual(
      filterChangedKeywords(rows, 4).map((row) => row.name),
      ['early', 'late'],
    )
  })

  it('keeps every seeded keyword in each period, because each one moved', () => {
    for (const days of [7, 14, 21]) {
      assert.equal(filterChangedKeywords(KEYWORDS, days).length, KEYWORDS.length)
      assert.equal(
        KEYWORDS.every((keyword) => keywordMoved(recentValues(keyword.ranks, days))),
        true,
      )
    }
  })
})

describe('jumpOntoRun', () => {
  it('marks a gain of three or more on the newer run', () => {
    const runs = toRuns(displayOrder([10, 10, 7, 7]))
    assert.deepEqual(jumpOntoRun(runs, 0), { places: 3 })
    assert.equal(jumpOntoRun(runs, 1), null)
  })

  it('marks a drop of three or more on the newer run', () => {
    const runs = toRuns(displayOrder([4, 4, 8]))
    assert.deepEqual(jumpOntoRun(runs, 0), { places: -4 })
  })

  it('ignores a move of one or two places', () => {
    const runs = toRuns(displayOrder([8, 6, 5]))
    assert.equal(jumpOntoRun(runs, 0), null)
    assert.equal(jumpOntoRun(runs, 1), null)
  })

  it('skips a missing rank and compares with the previous ranked run', () => {
    const runs = toRuns(displayOrder([12, null, 7]))
    assert.deepEqual(jumpOntoRun(runs, 0), { places: 5 })
  })

  it('does not mark a hatch or the oldest run', () => {
    const runs = toRuns(displayOrder([9, null, 9]))
    assert.equal(jumpOntoRun(runs, 0), null)
    assert.equal(jumpOntoRun(runs, 1), null)
    assert.equal(jumpOntoRun(runs, 2), null)
  })
})

describe('jumpPhrase', () => {
  it('names the direction and the place count', () => {
    assert.equal(jumpPhrase(3), 'up 3 places')
    assert.equal(jumpPhrase(-4), 'down 4 places')
  })
})
