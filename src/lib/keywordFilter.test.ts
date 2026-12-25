import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { KEYWORDS } from '../data/keywords.ts'
import { emptyKeywordMessage, filterKeywordsByName, keywordNameParts } from './keywordFilter.ts'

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

describe('keywordNameParts', () => {
  it('leaves the name unmarked when the query is empty', () => {
    assert.deepEqual(keywordNameParts('shampoo', ''), [{ text: 'shampoo', match: false }])
    assert.deepEqual(keywordNameParts('shampoo', '   '), [{ text: 'shampoo', match: false }])
  })

  it('marks the matched letters and keeps the original case', () => {
    assert.deepEqual(keywordNameParts('Retinol Serum', 'serum'), [
      { text: 'Retinol ', match: false },
      { text: 'Serum', match: true },
    ])
  })

  it('marks every occurrence', () => {
    assert.deepEqual(keywordNameParts('shampoo', 'o'), [
      { text: 'shamp', match: false },
      { text: 'o', match: true },
      { text: 'o', match: true },
    ])
  })

  it('joins back to the original name', () => {
    const name = 'shampoo and conditioner'
    const parts = keywordNameParts(name, 'SHAM')
    assert.equal(parts.map((part) => part.text).join(''), name)
    assert.deepEqual(
      parts.filter((part) => part.match).map((part) => part.text),
      ['sham'],
    )
  })

  it('marks nothing when the name does not contain the query', () => {
    assert.deepEqual(keywordNameParts('beauty', 'zzz'), [{ text: 'beauty', match: false }])
  })
})

describe('emptyKeywordMessage', () => {
  it('quotes the trimmed query', () => {
    assert.equal(emptyKeywordMessage('zzz'), 'No keyword matches "zzz"')
    assert.equal(emptyKeywordMessage('  serum  '), 'No keyword matches "serum"')
  })

  it('names the changed-only empty state', () => {
    assert.equal(emptyKeywordMessage(''), 'No keyword matches ""')
    assert.equal(emptyKeywordMessage('', true), 'No keyword changed in this period')
    assert.equal(emptyKeywordMessage('serum', true, true), 'No changed keyword matches "serum"')
    assert.equal(emptyKeywordMessage('zzz', true, false), 'No keyword matches "zzz"')
  })
})
