import type { CSSProperties } from 'react'
import { cn } from './cn.ts'

export const CHECK_W = 40
export const NAME_W = 240
export const LABEL_W = 140
export const RANK_W = 90
export const DAY_W = 72
export const DATE_ORIGIN = CHECK_W + NAME_W + LABEL_W + RANK_W
export const DAY_COUNT = 21
export const TABLE_WIDTH = DATE_ORIGIN + DAY_COUNT * DAY_W

/**
 * Table widths at or above this keep the desktop columns.
 * Narrower tables drop the label column so the rank runs stay on screen.
 */
export const WIDE_TABLE_MIN = 840

export type ColumnLayout = {
  check: number
  name: number
  label: number
  rank: number
  day: number
}

export const WIDE_LAYOUT: ColumnLayout = {
  check: CHECK_W,
  name: NAME_W,
  label: LABEL_W,
  rank: RANK_W,
  day: DAY_W,
}

export function layoutForWidth(width: number): ColumnLayout {
  if (width >= WIDE_TABLE_MIN) return WIDE_LAYOUT
  if (width >= 560) return { check: 36, name: 188, label: 0, rank: 72, day: DAY_W }
  // No label or average: a phone has room for about three day columns, which is enough to read a merged run.
  return { check: 32, name: 124, label: 0, rank: 0, day: DAY_W }
}

export function dateOriginOf(layout: ColumnLayout): number {
  return layout.check + layout.name + layout.label + layout.rank
}

export function columnVars(layout: ColumnLayout, pane: number): CSSProperties {
  const origin = dateOriginOf(layout)
  return {
    '--col-0': '0px',
    '--col-1': `${layout.check}px`,
    '--col-2': `${layout.check + layout.name}px`,
    '--col-3': `${origin - layout.rank}px`,
    '--date-origin': `${origin}px`,
    '--day-pane': `${Math.max(0, pane)}px`,
  } as CSSProperties
}

export function tableWidth(dayCount: number, layout: ColumnLayout = WIDE_LAYOUT): number {
  return dateOriginOf(layout) + dayCount * layout.day
}

export function edgeColumn(layout: ColumnLayout): 0 | 1 | 2 | 3 {
  if (layout.rank > 0) return 3
  if (layout.label > 0) return 2
  return 1
}

export function stickyClass(
  column: 0 | 1 | 2 | 3,
  options: { scrolled: boolean; header?: boolean; tone: 'primary' | 'secondary' },
  layout: ColumnLayout = WIDE_LAYOUT,
): string {
  return cn(
    'sticky box-border',
    options.header ? 'top-0 z-30' : 'z-10',
    options.tone === 'primary' ? 'bg-bg-primary' : 'bg-bg-secondary',
    column === 0 && 'left-[var(--col-0)]',
    column === 1 && 'left-[var(--col-1)]',
    column === 2 && 'left-[var(--col-2)]',
    column === 3 && 'left-[var(--col-3)]',
    column === edgeColumn(layout) && options.scrolled && 'border-r border-border-primary shadow-sticky',
  )
}
