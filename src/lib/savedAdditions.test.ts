import assert from 'node:assert/strict'
import test from 'node:test'
import type { TrackerEvent } from '../data/events.ts'
import { createKeyword } from './newKeyword.ts'
import { parseAdditions, serializeAdditions } from './savedAdditions.ts'

const event: TrackerEvent = {
  id: 'e1',
  name: 'Coupon week',
  label: 'Coupon week',
  color: 'teal',
  startDate: '2026-09-10',
  endDate: '2026-09-12',
}

test('added keywords and events come back in the same order', () => {
  const raw = serializeAdditions({ keywords: [createKeyword('hair oil', ['Generic']), createKeyword('balm', [])], events: [event] })
  const back = parseAdditions(raw)
  assert.deepEqual(
    back.keywords.map(({ name, labels }) => [name, labels]),
    [
      ['hair oil', ['Generic']],
      ['balm', []],
    ],
  )
  assert.ok(back.keywords.every((keyword) => keyword.ranks.length > 0 && keyword.ranks.every((rank) => rank === null)))
  assert.deepEqual(back.events, [event])
})

test('no ranks are written to storage', () => {
  assert.ok(!serializeAdditions({ keywords: [createKeyword('hair oil', [])], events: [] }).includes('ranks'))
})

test('missing or broken storage gives an empty list', () => {
  for (const raw of [null, '', 'not json', 'null', '[]', '{"keywords":3,"events":"x"}']) {
    assert.deepEqual(parseAdditions(raw), { keywords: [], events: [] })
  }
})

test('entries the drawers could not have made are skipped', () => {
  const raw = JSON.stringify({
    keywords: [{ name: 'Skin  Care' }, { name: 'balm' }, { name: ' BALM' }, { name: '' }, 4, { name: 'x'.repeat(81) }],
    events: [event, event, { ...event, id: 'e2', color: 'black' }, { ...event, id: 'e3', startDate: '2026-09-20' }, null],
  })
  const back = parseAdditions(raw)
  assert.deepEqual(back.keywords.map((keyword) => keyword.name), ['balm'])
  assert.deepEqual(back.events, [event])
})
