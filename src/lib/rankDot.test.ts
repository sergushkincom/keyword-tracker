import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { rankDotDiameter, rankDotDiameterForStep } from './rankDot.ts'

describe('rankDotDiameter', () => {
  it('draws a larger dot for a better rank band', () => {
    assert.equal(rankDotDiameter(1), 12)
    assert.equal(rankDotDiameter(5), 12)
    assert.equal(rankDotDiameter(6), 10)
    assert.equal(rankDotDiameter(15), 10)
    assert.equal(rankDotDiameter(16), 8)
    assert.equal(rankDotDiameter(40), 8)
    assert.equal(rankDotDiameter(41), 6.5)
    assert.equal(rankDotDiameter(70), 6.5)
    assert.equal(rankDotDiameter(71), 5)
    assert.equal(rankDotDiameter(100), 5)
    assert.equal(rankDotDiameter(101), 3.5)
  })

  it('keeps the six legend sizes in the same order as the bands', () => {
    const sizes = ([1, 2, 3, 4, 5, 6] as const).map(rankDotDiameterForStep)
    for (let i = 1; i < sizes.length; i += 1) {
      assert.ok(sizes[i]! < sizes[i - 1]!, `step ${i + 1} is smaller than step ${i}`)
    }
  })
})
