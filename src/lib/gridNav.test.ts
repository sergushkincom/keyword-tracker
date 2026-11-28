import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextCursor, type GridSlot } from './gridNav.ts'

function slotsFrom(rows: readonly (readonly number[])[]): GridSlot[] {
  const slots: GridSlot[] = []
  rows.forEach((spans, row) => {
    let col = 0
    for (const span of spans) {
      slots.push({ row, col, span })
      col += span
    }
  })
  return slots
}

describe('nextCursor', () => {
  const slots = slotsFrom([
    [1, 1, 3, 1],
    [1, 1, 1, 1, 1, 1],
    [6],
  ])

  it('steps right and left across a merged cell', () => {
    const right = nextCursor(slots, { index: 1, anchor: 1 }, 'ArrowRight')
    assert.deepEqual(right, { index: 2, anchor: 2 })
    assert.deepEqual(nextCursor(slots, right, 'ArrowRight'), { index: 3, anchor: 5 })
    assert.deepEqual(nextCursor(slots, { index: 3, anchor: 5 }, 'ArrowLeft'), { index: 2, anchor: 2 })
  })

  it('stays put at the ends of a row', () => {
    assert.deepEqual(nextCursor(slots, { index: 0, anchor: 0 }, 'ArrowLeft'), { index: 0, anchor: 0 })
    assert.deepEqual(nextCursor(slots, { index: 3, anchor: 5 }, 'ArrowRight'), { index: 3, anchor: 5 })
  })

  it('keeps the column when moving through a cell that spans the row', () => {
    const down = nextCursor(slots, { index: 2, anchor: 2 }, 'ArrowDown')
    assert.deepEqual(down, { index: 6, anchor: 2 })
    const across = nextCursor(slots, down, 'ArrowDown')
    assert.deepEqual(across, { index: 10, anchor: 2 })
    assert.deepEqual(nextCursor(slots, across, 'ArrowUp'), { index: 6, anchor: 2 })
  })

  it('moves to the ends of the row and of the grid', () => {
    assert.deepEqual(nextCursor(slots, { index: 2, anchor: 2 }, 'Home'), { index: 0, anchor: 0 })
    assert.deepEqual(nextCursor(slots, { index: 2, anchor: 2 }, 'End'), { index: 3, anchor: 5 })
    assert.deepEqual(nextCursor(slots, { index: 2, anchor: 2 }, 'Home', true), { index: 0, anchor: 0 })
    assert.deepEqual(nextCursor(slots, { index: 2, anchor: 2 }, 'End', true), { index: 10, anchor: 0 })
  })

  it('does not leave the first or last row', () => {
    assert.deepEqual(nextCursor(slots, { index: 0, anchor: 0 }, 'ArrowUp'), { index: 0, anchor: 0 })
    assert.deepEqual(nextCursor(slots, { index: 10, anchor: 0 }, 'ArrowDown'), { index: 10, anchor: 0 })
  })
})
