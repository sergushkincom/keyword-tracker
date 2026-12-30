import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { highlightPercent, pointerInBox, tiltFromPointer } from './tilt.ts'

const box = { left: 10, top: 20, width: 64, height: 64 }

describe('pointerInBox', () => {
  it('is zero at the centre', () => {
    assert.deepEqual(pointerInBox(42, 52, box), { x: 0, y: 0 })
  })

  it('is −0.5 at the top-left corner', () => {
    assert.deepEqual(pointerInBox(10, 20, box), { x: -0.5, y: -0.5 })
  })

  it('is 0.5 at the bottom-right corner', () => {
    assert.deepEqual(pointerInBox(74, 84, box), { x: 0.5, y: 0.5 })
  })

  it('stays at rest when the box has no size', () => {
    assert.deepEqual(pointerInBox(0, 0, { left: 0, top: 0, width: 0, height: 10 }), { x: 0, y: 0 })
  })
})

describe('tiltFromPointer', () => {
  it('tips the top toward the pointer', () => {
    const tilt = tiltFromPointer({ x: 0, y: -0.5 }, 22)
    assert.equal(tilt.rotateX, -22)
    assert.equal(tilt.rotateY === 0, true)
  })

  it('tips the right side toward the pointer', () => {
    const tilt = tiltFromPointer({ x: 0.5, y: 0 }, 22)
    assert.equal(tilt.rotateX, 0)
    assert.equal(tilt.rotateY, -22)
  })
})

describe('highlightPercent', () => {
  it('maps the centre to 50%', () => {
    assert.equal(highlightPercent(0), 50)
  })

  it('maps the edges to 0% and 100%', () => {
    assert.equal(highlightPercent(-0.5), 0)
    assert.equal(highlightPercent(0.5), 100)
  })
})
