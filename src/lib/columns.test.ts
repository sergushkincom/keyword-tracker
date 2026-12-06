import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DATE_ORIGIN, DAY_W, dateOriginOf, layoutForWidth } from './columns.ts'

describe('layoutForWidth', () => {
  it('keeps the production columns when the table is wide', () => {
    const layout = layoutForWidth(1368)
    assert.equal(layout.check, 40)
    assert.equal(layout.name, 240)
    assert.equal(layout.label, 140)
    assert.equal(layout.rank, 90)
    assert.equal(layout.day, DAY_W)
    assert.equal(dateOriginOf(layout), DATE_ORIGIN)
    assert.equal(DATE_ORIGIN, 510)
  })

  it('drops the label column on a tablet-width table', () => {
    const layout = layoutForWidth(694)
    assert.equal(layout.label, 0)
    assert.equal(layout.day, DAY_W)
    assert.ok(dateOriginOf(layout) < 360)
  })

  it('uses a shorter name column on a phone-width table', () => {
    const phone = layoutForWidth(316)
    const tablet = layoutForWidth(694)
    assert.equal(phone.label, 0)
    assert.equal(phone.rank, 0)
    assert.equal(phone.day, DAY_W)
    assert.ok(phone.name < tablet.name)
    assert.ok(dateOriginOf(phone) < dateOriginOf(tablet))
    assert.equal(dateOriginOf(phone), phone.check + phone.name)
  })
})
