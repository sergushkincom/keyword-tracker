import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS, averageRank, type Keyword } from '../data/keywords.ts'
import { axisForDays, displayAxisFor } from './dates.ts'
import { csvFileName, keywordsCsv } from './exportCsv.ts'
import { filterKeywordsByName } from './keywordFilter.ts'

const week = displayAxisFor(axisForDays(7))
const lines = (csv: string) => csv.trimEnd().split('\r\n')

describe('keywordsCsv', () => {
  it('writes the open window, newest day first', () => {
    const beauty = KEYWORDS.filter((keyword) => keyword.id === 'beauty')
    const [header, row] = lines(keywordsCsv(beauty, week))
    assert.equal(
      header,
      'Keyword,Labels,Average rank,2026-09-24,2026-09-23,2026-09-22,2026-09-21,2026-09-20,2026-09-19,2026-09-18',
    )
    const average = averageRank([38, 38, 42, 42, 46, 46, 52])
    assert.equal(row, `beauty,Generic,${average},52,46,46,42,42,38,38`)
  })

  it('writes only the rows the filter keeps', () => {
    const kept = filterKeywordsByName(KEYWORDS, 'shampoo')
    assert.equal(lines(keywordsCsv(kept, week)).length, kept.length + 1)
    assert.ok(kept.length < KEYWORDS.length)
  })

  it('leaves a missing rank empty and quotes commas and quotes', () => {
    const keyword: Keyword = { id: 'x', name: 'say "hi", now', labels: ['A', 'B'], ranks: Array<null>(21).fill(null) }
    assert.equal(lines(keywordsCsv([keyword], week))[1], '"say ""hi"", now","A, B",,,,,,,,')
  })
})

describe('csvFileName', () => {
  it('names the oldest and the newest day', () => {
    assert.equal(csvFileName(week), 'keyword-ranks_2026-09-18_2026-09-24.csv')
  })
})
