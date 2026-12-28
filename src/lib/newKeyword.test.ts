import assert from 'node:assert/strict'
import test from 'node:test'
import { KEYWORDS, averageRank } from '../data/keywords.ts'
import { KEYWORD_LABELS, createKeyword, isTrackedKeyword } from './newKeyword.ts'
import { rankChangeSummary } from './rankChange.ts'

test('a new keyword covers every day and has no rank', () => {
  const keyword = createKeyword('  Hair   Oil ', ['Generic'])
  assert.equal(keyword.name, 'hair oil')
  assert.deepEqual(keyword.labels, ['Generic'])
  assert.equal(keyword.ranks.length, KEYWORDS[0].ranks.length)
  assert.ok(keyword.ranks.every((rank) => rank === null))
  assert.equal(averageRank(keyword.ranks), '—')
})

test('a new keyword does not change the biggest gain and drop', () => {
  assert.equal(rankChangeSummary([createKeyword('hair oil', []), ...KEYWORDS]), rankChangeSummary(KEYWORDS))
})

test('a keyword that is already in the table is found whatever its case and spaces', () => {
  assert.equal(isTrackedKeyword(' Skin  CARE ', KEYWORDS), true)
  assert.equal(isTrackedKeyword('skin', KEYWORDS), false)
  assert.equal(isTrackedKeyword('   ', KEYWORDS), false)
})

test('each label is offered once', () => {
  assert.equal(new Set(KEYWORD_LABELS).size, KEYWORD_LABELS.length)
  assert.ok(KEYWORD_LABELS.includes('Brand'))
})
