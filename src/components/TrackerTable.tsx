import { ArrowDown, ChevronRight, SearchX } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import type { Keyword } from '../data/keywords.ts'
import type { TrackerEvent } from '../data/events.ts'
import { DISPLAY_AXIS, recentValues, type DayColumn } from '../lib/dates.ts'
import { rankChangeSummary, rankExtremes } from '../lib/rankChange.ts'
import { useMoveFlash, type MoveFlash } from '../lib/useMoveFlash.ts'
import { columnDayLabel, trackerTableLabel } from '../lib/rankLabel.ts'
import { useGridKeyboard } from '../lib/useGridKeyboard.ts'
import { DAY_W, columnVars, dateOriginOf, layoutForWidth, stickyClass, type ColumnLayout } from '../lib/columns.ts'
import { COLUMN_WASH, type Span } from '../lib/highlight.ts'
import { emptyKeywordMessage } from '../lib/keywordFilter.ts'
import { cn, iconStroke } from '../lib/cn.ts'
import { EventRow } from './EventRow.tsx'
import { KeywordRow } from './KeywordRow.tsx'
import { Legend } from './Legend.tsx'
import { RollingNumber } from './RollingNumber.tsx'
import { Wash } from './RankCell.tsx'

/** A stacked empty state fits in this height. Shorter blocks stay on one line so the row does not grow. */
const ROOMY_EMPTY_HEIGHT = 168

function initialTableWidth(): number {
  if (typeof window === 'undefined') return 1200
  return Math.max(0, window.innerWidth - 72)
}

type TrackerTableProps = {
  keywords: readonly Keyword[]
  query: string
  onlyChanged: boolean
  searchMatched: boolean
  onClearFilter: () => void
  events: TrackerEvent[]
  displayAxis: readonly DayColumn[]
  drawerOpen: boolean
  span: Span | null
  onSpanChange: (span: Span) => void
  selected: ReadonlySet<string>
  onToggleSelected: (id: string) => void
  enteredId: string | null
  onEntered: () => void
}

function rowFlash(
  name: string,
  extremes: { gains: { name: string }[]; drops: { name: string }[] },
  phase: MoveFlash,
): 'gain' | 'drop' | 'gain-out' | 'drop-out' | undefined {
  if (!phase) return undefined
  const kind = extremes.gains.some((move) => move.name === name)
    ? 'gain'
    : extremes.drops.some((move) => move.name === name)
      ? 'drop'
      : null
  if (!kind) return undefined
  return phase === 'out' ? `${kind}-out` : kind
}

function legendBackground(span: Span | null, origin: number): CSSProperties | undefined {
  if (!span) return undefined
  const left = origin + span.start * DAY_W
  const right = origin + (span.end + 1) * DAY_W
  return {
    backgroundImage: `linear-gradient(to right, transparent ${left}px, ${COLUMN_WASH} ${left}px, ${COLUMN_WASH} ${right}px, transparent ${right}px)`,
  }
}

export function TrackerTable({
  keywords,
  query,
  onlyChanged,
  searchMatched,
  onClearFilter,
  events,
  displayAxis,
  drawerOpen,
  span,
  onSpanChange,
  selected,
  onToggleSelected,
  enteredId,
  onEntered,
}: TrackerTableProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const keywordBodyRef = useRef<HTMLTableSectionElement>(null)
  const captionRef = useRef<HTMLTableCaptionElement>(null)
  const [keywordBodyHeight, setKeywordBodyHeight] = useState(0)
  const [captionHeight, setCaptionHeight] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [viewportWidth, setViewportWidth] = useState(initialTableWidth)
  const [eventsOpen, setEventsOpen] = useState(true)
  const [keywordsOpen, setKeywordsOpen] = useState(true)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const headerSticky = { scrolled, header: true, tone: 'secondary' as const }
  const layout = layoutForWidth(viewportWidth)
  const origin = dateOriginOf(layout)
  const pane = Math.max(0, viewportWidth - origin)
  const showLabel = layout.label > 0
  const showRank = layout.rank > 0
  const lead = 2 + (showLabel ? 1 : 0) + (showRank ? 1 : 0)
  const caption = trackerTableLabel(displayAxis[displayAxis.length - 1]?.iso ?? '', displayAxis[0]?.iso ?? '')
  const windowRows = keywords.map((keyword) => ({
    name: keyword.name,
    ranks: recentValues(keyword.ranks, displayAxis.length),
  }))
  const summary = rankChangeSummary(windowRows)
  const extremes = rankExtremes(windowRows)
  const flashPhase = useMoveFlash(displayAxis.length)
  const structureKey = [
    displayAxis.map((day) => day.iso).join(','),
    events.map((event) => event.id).join(','),
    eventsOpen,
    keywordsOpen,
    keywords.map((keyword) => keyword.id).join(','),
    [...expanded].join(','),
    layout.label,
    layout.name,
  ].join('|')
  const grid = useGridKeyboard(scrollerRef, tableRef, structureKey, origin)

  useLayoutEffect(() => {
    const element = scrollerRef.current
    if (!element) return
    const update = () => setViewportWidth(element.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Hold the keyword block, and the caption, at the height they had with rows.
  // A shorter "no rank changes" line would otherwise pull the table up on a narrow window.
  useLayoutEffect(() => {
    const body = keywordBodyRef.current
    if (!body || !keywordsOpen || keywords.length === 0) return
    const next = body.offsetHeight
    if (next > 0) setKeywordBodyHeight((current) => (current === next ? current : next))
  }, [keywords, keywordsOpen, expanded, displayAxis, layout])

  useLayoutEffect(() => {
    const caption = captionRef.current
    if (!caption || keywords.length === 0) return
    const next = caption.offsetHeight
    if (next > 0) setCaptionHeight((current) => (current === next ? current : next))
  }, [keywords, displayAxis, viewportWidth, summary])

  function indexFromClientX(clientX: number): number {
    const element = scrollerRef.current
    if (!element) return 0
    const x = clientX - element.getBoundingClientRect().left + element.scrollLeft
    const raw = Math.floor((x - origin) / DAY_W)
    return Math.min(displayAxis.length - 1, Math.max(0, raw))
  }

  function onHeaderPointerDown(event: ReactPointerEvent<HTMLTableCellElement>, index: number) {
    if (!drawerOpen) return
    event.preventDefault()
    onSpanChange({ start: index, end: index })
    const move = (pointer: PointerEvent) => {
      const next = indexFromClientX(pointer.clientX)
      onSpanChange({ start: Math.min(index, next), end: Math.max(index, next) })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  function toggleExpanded(id: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div
      ref={scrollerRef}
      className="tracker-table min-h-0 min-w-0 flex-1 overflow-auto rounded-card border border-border-primary bg-bg-primary"
      style={columnVars(layout, pane)}
      onScroll={(event) => setScrolled(event.currentTarget.scrollLeft > 0)}
    >
      <table
        ref={tableRef}
        role="grid"
        aria-labelledby="tracker-caption rank-changes"
        className="w-max border-separate border-spacing-0 text-cell"
        onKeyDown={grid.onKeyDown}
        onFocus={grid.onFocus}
        onBlur={grid.onBlur}
      >
        <caption
          ref={captionRef}
          className="sticky left-0 z-40 border-b border-border-primary bg-bg-secondary px-3 py-2 text-left text-cell font-normal text-fg-secondary"
          style={keywords.length === 0 && captionHeight > 0 ? { minHeight: captionHeight } : undefined}
        >
          <span id="tracker-caption" className="block text-fg-primary">
            {caption}.
          </span>
          <span id="rank-changes" className="mt-0.5 block">
            {summary}
          </span>
        </caption>
        <colgroup>
          <col style={{ width: layout.check }} />
          <col style={{ width: layout.name }} />
          {showLabel ? <col style={{ width: layout.label }} /> : null}
          {showRank ? <col style={{ width: layout.rank }} /> : null}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className={cn(stickyClass(0, headerSticky, layout), 'border-b border-border-primary')}>
              <span className="sr-only">Select</span>
            </th>
            <th scope="col" className={cn(stickyClass(1, headerSticky, layout), 'border-b border-border-primary px-2 text-left font-normal text-fg-secondary')}>
              <span className="block truncate">Events</span>
            </th>
            {showLabel ? (
              <th scope="col" className={cn(stickyClass(2, headerSticky, layout), 'border-b border-border-primary px-2 text-left font-normal text-fg-secondary')}>
                Label
              </th>
            ) : null}
            {showRank ? (
              <th scope="col" className={cn(stickyClass(3, headerSticky, layout), 'border-b border-border-primary px-2 text-right font-normal text-fg-secondary')}>
                <span className="sr-only">Average rank</span>
                <span aria-hidden="true" className="inline-flex items-center justify-end gap-1">
                  {showLabel ? 'Av.Rank' : 'Avg'}
                  {showLabel ? <ArrowDown size={16} strokeWidth={iconStroke} className="text-fg-tertiary" /> : null}
                </span>
              </th>
            ) : null}
            {DISPLAY_AXIS.map((day, index) => {
              const open = index < displayAxis.length
              const selectedColumn = open && span !== null && index >= span.start && index <= span.end
              return (
                <th
                  key={day.iso}
                  scope="col"
                  data-date={open ? day.iso : undefined}
                  data-grid-skip={open ? undefined : 'true'}
                  aria-hidden={open ? undefined : true}
                  inert={open ? undefined : true}
                  className={cn(
                    'sticky top-0 z-20 overflow-hidden border-b border-border-primary bg-bg-secondary p-0 text-center font-normal',
                    open && drawerOpen && 'cursor-crosshair',
                    day.isToday && 'text-fg-brand-primary',
                    day.isWeekend && !day.isToday && 'text-fg-quaternary',
                    !day.isToday && !day.isWeekend && 'text-fg-secondary',
                  )}
                  style={selectedColumn ? { background: 'var(--bg-brand-tertiary)' } : undefined}
                  onPointerDown={open ? (event) => onHeaderPointerDown(event, index) : undefined}
                >
                  <div className="day-slot" style={{ width: open ? DAY_W : 0 }}>
                    <div className="py-1">
                      <span className="sr-only">{columnDayLabel(day.weekday, day.iso, day.isToday)}</span>
                      <span aria-hidden="true" className="block leading-4">{day.weekday}</span>
                      <span aria-hidden="true" className="block leading-4 tabular-nums">{day.day}</span>
                    </div>
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          <GroupHeader
            label={`Global events (${events.length})`}
            open={eventsOpen}
            scrolled={scrolled}
            span={span}
            displayAxis={displayAxis}
            layout={layout}
            onToggle={() => setEventsOpen((open) => !open)}
          />
          {eventsOpen
            ? events.map((event) => (
                <EventRow
                  key={event.id}
                  displayAxis={displayAxis}
                  name={event.name}
                  label={event.label}
                  color={event.color}
                  startDate={event.startDate}
                  endDate={event.endDate}
                  span={span}
                  scrolled={scrolled}
                  animate={event.id === enteredId}
                  onAnimated={event.id === enteredId ? onEntered : undefined}
                  layout={layout}
                />
              ))
            : null}
          <tr>
            <td
              colSpan={lead + displayAxis.length}
              className="relative z-[15] border-b border-border-primary bg-bg-primary p-1"
              style={legendBackground(span, origin)}
            >
              <div className="day-fill">
                <div className="sticky left-0 flex justify-end" style={{ width: viewportWidth || undefined }}>
                  <Legend days={displayAxis.length} />
                </div>
              </div>
            </td>
            {DISPLAY_AXIS.length > displayAxis.length ? (
              <td
                colSpan={DISPLAY_AXIS.length - displayAxis.length}
                data-grid-skip="true"
                aria-hidden
                inert
                className="border-b border-border-primary p-0"
              />
            ) : null}
          </tr>
          <GroupHeader
            label="Keywords"
            count={keywords.length}
            open={keywordsOpen}
            scrolled={scrolled}
            span={span}
            displayAxis={displayAxis}
            layout={layout}
            onToggle={() => setKeywordsOpen((open) => !open)}
          />
        </tbody>
        <tbody ref={keywordBodyRef}>
          {keywordsOpen && keywords.length === 0 ? (
            <EmptyFilter
              query={query}
              onlyChanged={onlyChanged}
              searchMatched={searchMatched}
              height={keywordBodyHeight}
              viewportWidth={viewportWidth}
              colSpan={lead + DISPLAY_AXIS.length}
              onClear={onClearFilter}
            />
          ) : null}
          {keywordsOpen
            ? keywords.map((keyword) => (
                <KeywordRow
                  key={keyword.id}
                  keyword={keyword}
                  displayAxis={displayAxis}
                  selected={selected.has(keyword.id)}
                  expanded={expanded.has(keyword.id)}
                  scrolled={scrolled}
                  span={span}
                  flash={rowFlash(keyword.name, extremes, flashPhase)}
                  layout={layout}
                  pane={showLabel ? undefined : pane}
                  query={query}
                  onToggleSelected={onToggleSelected}
                  onToggleExpanded={toggleExpanded}
                />
              ))
            : null}
        </tbody>
      </table>
    </div>
  )
}

function GroupHeader({
  label,
  count,
  open,
  scrolled,
  span,
  displayAxis,
  layout,
  onToggle,
}: {
  label: string
  count?: number
  open: boolean
  scrolled: boolean
  span: Span | null
  displayAxis: readonly DayColumn[]
  layout: ColumnLayout
  onToggle: () => void
}) {
  const sticky = { scrolled, tone: 'secondary' as const }
  return (
    <tr>
      <td className={cn(stickyClass(0, sticky, layout), 'h-9 border-b border-border-primary bg-bg-secondary')} />
      <th scope="row" className={cn(stickyClass(1, sticky, layout), 'h-9 border-b border-border-primary text-left font-normal')}>
        <button
          type="button"
          className="flex h-full w-0 min-w-full items-center gap-1 overflow-hidden px-2 text-fg-secondary"
          aria-expanded={open}
          onClick={onToggle}
        >
          <ChevronRight size={16} strokeWidth={iconStroke} className={cn('shrink-0', open && 'rotate-90')} />
          {count === undefined ? (
            <span className="truncate">{label}</span>
          ) : (
            <>
              <span className="sr-only">{`${label} (${count})`}</span>
              <span aria-hidden="true" className="flex min-w-0 items-center">
                <span className="truncate">{label}</span>
                <span className="inline-flex shrink-0 items-center">
                  <span className="whitespace-pre"> (</span>
                  <RollingNumber value={String(count)} />
                  <span>)</span>
                </span>
              </span>
            </>
          )}
        </button>
      </th>
      {layout.label > 0 ? <td className={cn(stickyClass(2, sticky, layout), 'h-9 border-b border-border-primary')} /> : null}
      {layout.rank > 0 ? <td className={cn(stickyClass(3, sticky, layout), 'h-9 border-b border-border-primary')} /> : null}
      {DISPLAY_AXIS.map((day, index) => {
        const open = index < displayAxis.length
        return (
          <td
            key={day.iso}
            data-grid-skip={open ? undefined : 'true'}
            aria-hidden={open ? undefined : true}
            inert={open ? undefined : true}
            className="relative h-9 overflow-hidden border-b border-border-primary bg-bg-secondary p-0"
          >
            {open ? <Wash startIndex={index} length={1} span={span} /> : null}
          </td>
        )
      })}
    </tr>
  )
}

function EmptyFilter({
  query,
  onlyChanged,
  searchMatched,
  height,
  viewportWidth,
  colSpan,
  onClear,
}: {
  query: string
  onlyChanged: boolean
  searchMatched: boolean
  height: number
  viewportWidth: number
  colSpan: number
  onClear: () => void
}) {
  const roomy = height >= ROOMY_EMPTY_HEIGHT
  const message = emptyKeywordMessage(query, onlyChanged, searchMatched)
  return (
    <tr data-keyword-empty="">
      <td
        colSpan={colSpan}
        data-grid-skip="true"
        className={cn('border-b border-border-primary p-0', roomy ? 'align-top' : 'align-middle')}
        style={height > 0 ? { height } : undefined}
      >
        <div
          className={cn(
            'sticky left-0 flex justify-center',
            roomy ? 'flex-col items-center gap-3 px-3 pt-8 text-center' : 'items-center gap-2 px-3',
          )}
          style={{ width: viewportWidth || undefined }}
        >
          <SearchX
            size={roomy ? 32 : 16}
            strokeWidth={iconStroke}
            aria-hidden="true"
            className="shrink-0 text-fg-tertiary"
          />
          <p className={cn('min-w-0 text-fg-secondary', roomy ? 'line-clamp-2 max-w-md' : 'truncate')}>{message}</p>
          <button
            type="button"
            className={cn(
              'shrink-0 rounded-control border border-border-input bg-bg-input text-fg-primary hover:bg-bg-primary-hover',
              roomy ? 'h-8 px-3' : 'h-7 px-2',
            )}
            onClick={onClear}
          >
            Clear filter
          </button>
        </div>
      </td>
    </tr>
  )
}
