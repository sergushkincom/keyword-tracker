import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS } from '../data/keywords.ts'
import { filterKeywordsByName } from './keywordFilter.ts'

const NAMES = [
  'shampoo and conditioner',
  'beauty',
  'shampoo',
  'skin care',
  'vitamin c',
  'collagen peptides',
  'the ordinary',
  'retinol serum',
  'niacinamide',
  'face moisturizer',
] as const

describe('filterKeywordsByName', () => {
  it('returns all ten seeded keywords when the query is empty', () => {
    const matched = filterKeywordsByName(KEYWORDS, '')
    assert.equal(matched.length, 10)
    assert.deepEqual(
      matched.map((keyword) => keyword.name),
      NAMES,
    )
  })

  it('treats a whitespace query as empty', () => {
    assert.equal(filterKeywordsByName(KEYWORDS, '   ').length, 10)
  })

  it('matches a name without caring about case', () => {
    assert.deepEqual(
      filterKeywordsByName(KEYWORDS, 'SHAMPOO').map((keyword) => keyword.name),
      ['shampoo and conditioner', 'shampoo'],
    )
  })

  it('matches part of a name', () => {
    assert.deepEqual(
      filterKeywordsByName(KEYWORDS, 'SeRuM').map((keyword) => keyword.name),
      ['retinol serum'],
    )
  })

  it('does not match labels', () => {
    assert.deepEqual(filterKeywordsByName(KEYWORDS, 'hero'), [])
    assert.deepEqual(filterKeywordsByName(KEYWORDS, 'ingredient'), [])
  })

  it('returns no rows when nothing matches', () => {
    assert.deepEqual(filterKeywordsByName(KEYWORDS, 'zzz'), [])
  })
})
