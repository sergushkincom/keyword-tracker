export type GridSlot = {
  row: number
  col: number
  span: number
}

export type GridCursor = {
  index: number
  anchor: number
}

export type GridKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End'

const KEYS = new Set<string>(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End'])

export function gridKeyFromEvent(event: {
  key: string
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  shiftKey: boolean
}): { key: GridKey; ctrl: boolean } | null {
  if (!KEYS.has(event.key)) return null
  if (event.altKey || event.metaKey || event.shiftKey) return null
  if (event.ctrlKey && event.key !== 'Home' && event.key !== 'End') return null
  return { key: event.key as GridKey, ctrl: event.ctrlKey }
}

/** Column anchor stays put when moving vertically, so a merged cell does not pull the cursor left. */
export function nextCursor(slots: readonly GridSlot[], cursor: GridCursor, key: GridKey, ctrl = false): GridCursor {
  if (slots.length === 0) return cursor
  const index = cursor.index >= 0 && cursor.index < slots.length ? cursor.index : 0
  const slot = slots[index]
  if (!slot) return cursor

  if ((key === 'Home' || key === 'End') && ctrl) {
    const edge = key === 'Home' ? 0 : slots.length - 1
    const edgeSlot = slots[edge]
    return { index: edge, anchor: edgeSlot?.col ?? 0 }
  }

  const inRow = (row: number) => slots.flatMap((item, itemIndex) => (item.row === row ? [{ item, itemIndex }] : []))

  if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
    const row = inRow(slot.row)
    if (row.length === 0) return cursor
    if (key === 'Home') {
      const first = row[0]
      return first ? { index: first.itemIndex, anchor: first.item.col } : cursor
    }
    if (key === 'End') {
      const last = row[row.length - 1]
      return last ? { index: last.itemIndex, anchor: last.item.col } : cursor
    }
    if (key === 'ArrowRight') {
      const next = row.find(({ item }) => item.col > slot.col)
      return next ? { index: next.itemIndex, anchor: next.item.col } : cursor
    }
    const prev = row.filter(({ item }) => item.col < slot.col)
    const last = prev[prev.length - 1]
    return last ? { index: last.itemIndex, anchor: last.item.col } : cursor
  }

  const targetRow = slot.row + (key === 'ArrowDown' ? 1 : -1)
  const row = inRow(targetRow)
  if (row.length === 0) return cursor
  const covered = row.find(({ item }) => cursor.anchor >= item.col && cursor.anchor < item.col + item.span)
  const pick = covered ?? row[row.length - 1]
  if (!pick) return cursor
  return { index: pick.itemIndex, anchor: cursor.anchor }
}

export function readGrid(table: HTMLTableElement): { slots: GridSlot[]; cells: HTMLTableCellElement[] } {
  const slots: GridSlot[] = []
  const cells: HTMLTableCellElement[] = []
  Array.from(table.rows).forEach((row, rowIndex) => {
    let col = 0
    Array.from(row.cells).forEach((cell) => {
      const span = cell.colSpan > 0 ? cell.colSpan : 1
      if (cell.dataset.gridSkip === 'true') {
        col += span
        return
      }
      slots.push({ row: rowIndex, col, span })
      cells.push(cell)
      col += span
    })
  })
  return { slots, cells }
}

export function focusTarget(cell: HTMLTableCellElement): HTMLElement {
  const button = cell.querySelector('button')
  return button instanceof HTMLElement ? button : cell
}

function activeIndex(cells: readonly HTMLTableCellElement[]): number {
  const index = cells.findIndex((cell) => cell.getAttribute('data-grid-active') === 'true')
  return index >= 0 ? index : 0
}

function applyActive(cells: readonly HTMLTableCellElement[], index: number) {
  cells.forEach((cell, cellIndex) => {
    const on = cellIndex === index
    const target = focusTarget(cell)
    if (on) cell.setAttribute('data-grid-active', 'true')
    else cell.removeAttribute('data-grid-active')
    if (target === cell) {
      cell.tabIndex = on ? 0 : -1
      return
    }
    cell.tabIndex = -1
    target.tabIndex = on ? 0 : -1
  })
}

function anchorFor(table: HTMLTableElement, slot: GridSlot | undefined, fallback: number): number {
  const stored = Number(table.dataset.gridAnchor)
  if (!slot || !Number.isInteger(stored)) return fallback
  if (stored >= slot.col && stored < slot.col + slot.span) return stored
  return fallback
}

export function syncGrid(table: HTMLTableElement) {
  const { slots, cells } = readGrid(table)
  if (cells.length === 0) return
  const index = activeIndex(cells)
  applyActive(cells, index)
  const slot = slots[index]
  table.dataset.gridAnchor = String(anchorFor(table, slot, slot?.col ?? 0))
}

export function noteFocus(table: HTMLTableElement, target: EventTarget | null) {
  if (!(target instanceof Element)) return
  const cell = target.closest('th, td')
  if (!(cell instanceof HTMLTableCellElement) || !table.contains(cell)) return
  const { slots, cells } = readGrid(table)
  const index = cells.indexOf(cell)
  if (index < 0) return
  applyActive(cells, index)
  const slot = slots[index]
  table.dataset.gridAnchor = String(anchorFor(table, slot, slot?.col ?? 0))
}

export function moveGrid(table: HTMLTableElement, key: GridKey, ctrl = false): HTMLElement | null {
  const { slots, cells } = readGrid(table)
  if (cells.length === 0) return null
  const index = activeIndex(cells)
  const slot = slots[index]
  const anchor = anchorFor(table, slot, slot?.col ?? 0)
  const next = nextCursor(slots, { index, anchor }, key, ctrl)
  const cell = cells[next.index]
  if (!cell) return null
  applyActive(cells, next.index)
  table.dataset.gridAnchor = String(next.anchor)
  return focusTarget(cell)
}

/** Keep the focused cell out from under the sticky columns and the sticky header. */
export function revealCell(scroller: HTMLElement, cell: HTMLElement, stickyLeft: number) {
  const scrollerRect = scroller.getBoundingClientRect()
  const cellRect = cell.getBoundingClientRect()
  const header = scroller.querySelector('thead')
  const inHeader = header?.contains(cell) ?? false
  const headerBottom = header?.getBoundingClientRect().bottom ?? scrollerRect.top
  const topLimit = inHeader ? scrollerRect.top : Math.max(scrollerRect.top, headerBottom)
  const leftLimit = scrollerRect.left + (cell.offsetLeft < stickyLeft ? 0 : stickyLeft)

  let scrollLeft = scroller.scrollLeft
  let scrollTop = scroller.scrollTop
  if (cellRect.left < leftLimit) scrollLeft -= leftLimit - cellRect.left
  else if (cellRect.right > scrollerRect.right) scrollLeft += cellRect.right - scrollerRect.right
  if (cellRect.top < topLimit) scrollTop -= topLimit - cellRect.top
  else if (cellRect.bottom > scrollerRect.bottom) scrollTop += cellRect.bottom - scrollerRect.bottom

  if (scrollLeft !== scroller.scrollLeft) scroller.scrollLeft = Math.max(0, scrollLeft)
  if (scrollTop !== scroller.scrollTop) scroller.scrollTop = Math.max(0, scrollTop)
}
