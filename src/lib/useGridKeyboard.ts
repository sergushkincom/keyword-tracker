import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type RefObject } from 'react'
import { DATE_ORIGIN } from './columns.ts'
import { focusTarget, gridKeyFromEvent, moveGrid, noteFocus, revealCell, syncGrid } from './gridNav.ts'

export function useGridKeyboard(
  scrollerRef: RefObject<HTMLDivElement | null>,
  tableRef: RefObject<HTMLTableElement | null>,
  structureKey: string,
) {
  const focusInside = useRef(false)

  useLayoutEffect(() => {
    const table = tableRef.current
    if (!table) return
    const active = document.activeElement
    const lost = focusInside.current && (!(active instanceof Node) || !table.contains(active))
    syncGrid(table)
    if (!lost) return
    const cell = table.querySelector('[data-grid-active="true"]')
    if (!(cell instanceof HTMLTableCellElement)) return
    const target = focusTarget(cell)
    target.focus({ preventScroll: true })
    const scroller = scrollerRef.current
    if (scroller) revealCell(scroller, cell, DATE_ORIGIN)
  }, [structureKey, scrollerRef, tableRef])

  function onKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    const parsed = gridKeyFromEvent(event)
    if (!parsed) return
    event.preventDefault()
    const table = event.currentTarget
    const target = moveGrid(table, parsed.key, parsed.ctrl)
    if (!target) return
    target.focus({ preventScroll: true })
    const scroller = scrollerRef.current
    const cell = target.closest('th, td')
    if (scroller && cell instanceof HTMLElement) revealCell(scroller, cell, DATE_ORIGIN)
  }

  function onFocus(event: FocusEvent<HTMLTableElement>) {
    focusInside.current = true
    noteFocus(event.currentTarget, event.target)
  }

  function onBlur(event: FocusEvent<HTMLTableElement>) {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    focusInside.current = false
  }

  return { onKeyDown, onFocus, onBlur }
}
