import { useRef, useState } from 'react'
import { Check, ChevronRight, Pin } from 'lucide-react'
import { averageRank, type Keyword } from '../data/keywords.ts'
import { DISPLAY_AXIS, displayIndex, olderValues, recentValues, type DayColumn } from '../lib/dates.ts'
import { type ColumnLayout, stickyClass } from '../lib/columns.ts'
import type { Span } from '../lib/highlight.ts'
import { keywordNameParts } from '../lib/keywordFilter.ts'
import { displayOrder, toRuns } from '../lib/runs.ts'
import { useRollFrom } from '../lib/useRollFrom.ts'
import { cn, iconStroke } from '../lib/cn.ts'
import { EventRow } from './EventRow.tsx'
import { RankTrendPopover } from './RankTrendPopover.tsx'
import { RollingNumber } from './RollingNumber.tsx'
import { SeriesCells } from './RankCell.tsx'

type KeywordRowProps = {
  keyword: Keyword
  displayAxis: readonly DayColumn[]
  selected: boolean
  expanded: boolean
  scrolled: boolean
  span: Span | null
  flash?: 'gain' | 'drop' | 'gain-out' | 'drop-out'
  layout: ColumnLayout
  pane?: number
  query: string
  onToggleSelected: (id: string) => void
  onToggleExpanded: (id: string) => void
}

function HighlightedKeyword({ name, query }: { name: string; query: string }) {
  return keywordNameParts(name, query).map((part, index) =>
    part.match ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
  )
}

function Chip({ children }: { children: string }) {
  return <span className="inline-flex h-5 items-center rounded-chip bg-bg-tertiary px-1 text-cell text-fg-secondary">{children}</span>
}

function ValueSeries({
  values,
  suffix,
  displayAxis,
  span,
  pane,
}: {
  values: readonly number[]
  suffix?: string
  displayAxis: readonly DayColumn[]
  span: Span | null
  pane?: number
}) {
  const rollFrom = useRollFrom(values, displayAxis.map((day) => day.iso))
  const hiddenAxis = DISPLAY_AXIS.slice(displayAxis.length)
  return (
    <>
      <SeriesCells
        runs={toRuns(displayOrder(recentValues(values, displayAxis.length)))}
        span={span}
        displayAxis={displayAxis}
        colorize={false}
        suffix={suffix}
        rollFrom={rollFrom}
        pane={pane}
      />
      {hiddenAxis.length > 0 ? (
        <SeriesCells
          runs={toRuns(displayOrder(olderValues(values, displayAxis.length)))}
          span={null}
          displayAxis={hiddenAxis}
          colorize={false}
          suffix={suffix}
          skip
        />
      ) : null}
    </>
  )
}

export function KeywordRow({
  keyword,
  displayAxis,
  selected,
  expanded,
  scrolled,
  span,
  flash,
  layout,
  pane,
  query,
  onToggleSelected,
  onToggleExpanded,
}: KeywordRowProps) {
  const days = displayAxis.length
  const ranks = recentValues(keyword.ranks, days)
  const runs = toRuns(displayOrder(ranks))
  const collapseLeft = displayIndex('2026-09-21', displayAxis)
  const collapseRight = displayIndex('2026-09-20', displayAxis)
  const expandable = Boolean(keyword.children?.length)
  const sticky = { scrolled, tone: 'primary' as const }
  const showLabel = layout.label > 0
  const shown = keyword.labels.slice(0, 2)
  const extra = keyword.labels.length - shown.length
  const isos = displayAxis.map((day) => day.iso)
  const rollFrom = useRollFrom(keyword.ranks, isos)
  const hiddenAxis = DISPLAY_AXIS.slice(days)
  const average = averageRank(ranks)
  const [trendHover, setTrendHover] = useState(false)
  const [trendFocus, setTrendFocus] = useState(false)
  const trendAnchor = useRef<HTMLTableCellElement>(null)
  const trendDays = [...displayAxis].reverse().map((day) => ({ iso: day.iso, isToday: day.isToday }))

  return (
    <>
      <tr data-keyword={keyword.id} data-rank-flash={flash}>
        <td className={cn(stickyClass(0, sticky, layout), 'h-9 border-b border-border-primary')}>
          <div className="flex h-full items-center justify-center">
            <button
              type="button"
              role="checkbox"
              aria-checked={selected}
              aria-label={`Select ${keyword.name}`}
              className={cn(
                "relative flex h-4 w-4 items-center justify-center rounded-chip border after:absolute after:-inset-2.5 after:content-['']",
                selected ? 'border-border-brand-primary bg-bg-brand-primary text-fg-on-brand' : 'border-border-input bg-bg-input',
              )}
              onClick={() => onToggleSelected(keyword.id)}
            >
              {selected ? <Check size={12} strokeWidth={iconStroke} /> : null}
            </button>
          </div>
        </td>
        <th
          ref={trendAnchor}
          scope="row"
          aria-labelledby={`${keyword.id}-name`}
          aria-describedby={`${keyword.id}-trend`}
          className={cn(stickyClass(1, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary text-left font-normal')}
          onMouseEnter={() => setTrendHover(true)}
          onMouseLeave={() => setTrendHover(false)}
          onFocus={() => setTrendFocus(true)}
          onBlur={(event) => {
            const next = event.relatedTarget
            if (next instanceof Node && event.currentTarget.contains(next)) return
            setTrendFocus(false)
          }}
        >
          <div className="flex h-full w-0 min-w-full items-center gap-1 overflow-hidden px-2">
            {expandable ? (
              <button
                type="button"
                className="relative flex h-4 w-4 items-center justify-center text-fg-tertiary after:absolute after:-inset-2 after:content-['']"
                aria-expanded={expanded}
                aria-label={`${expanded ? 'Collapse' : 'Expand'} ${keyword.name}`}
                aria-describedby={`${keyword.id}-trend`}
                onClick={() => onToggleExpanded(keyword.id)}
              >
                <ChevronRight size={16} strokeWidth={iconStroke} className={expanded ? 'rotate-90' : undefined} />
              </button>
            ) : null}
            {expandable ? <Pin size={16} strokeWidth={iconStroke} className="shrink-0 text-fg-tertiary" /> : null}
            <span id={`${keyword.id}-name`} className="truncate">
              <HighlightedKeyword name={keyword.name} query={query} />
            </span>
          </div>
          <RankTrendPopover
            id={`${keyword.id}-trend`}
            keywordId={keyword.id}
            name={keyword.name}
            ranks={ranks}
            days={trendDays}
            open={trendHover || trendFocus}
            anchor={trendAnchor}
          />
        </th>
        {showLabel ? (
          <td className={cn(stickyClass(2, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary px-2')}>
            <div className="flex items-center gap-1 overflow-hidden" style={{ width: layout.label - 16 }}>
              {shown.map((label) => (
                <Chip key={label}>{label}</Chip>
              ))}
              {extra > 0 ? <Chip>{`+${extra}`}</Chip> : null}
            </div>
          </td>
        ) : null}
        {layout.rank > 0 ? (
          <td className={cn(stickyClass(3, sticky, layout), 'h-9 border-b border-border-primary px-2 text-right tabular-nums text-fg-primary')}>
            <span className="sr-only">{average}</span>
            <RollingNumber value={average} />
          </td>
        ) : null}
        <SeriesCells
          runs={runs}
          span={span}
          displayAxis={displayAxis}
          colorize
          rollFrom={rollFrom}
          collapseLeft={keyword.id === 'shampoo' && collapseLeft >= 0 ? collapseLeft : undefined}
          collapseRight={keyword.id === 'shampoo' && collapseRight >= 0 ? collapseRight : undefined}
          pane={pane}
        />
        {hiddenAxis.length > 0 ? (
          <SeriesCells
            runs={toRuns(displayOrder(olderValues(keyword.ranks, days)))}
            span={null}
            displayAxis={hiddenAxis}
            colorize
            skip
          />
        ) : null}
      </tr>
      {expanded
        ? keyword.children?.map((child) =>
            child.kind === 'bar' ? (
              <EventRow
                key={child.id}
                name={child.name}
                label={child.label}
                color={child.color}
                displayAxis={displayAxis}
                startDate={child.startDate}
                endDate={child.endDate}
                span={span}
                scrolled={scrolled}
                indent
                chip={child.chip}
                layout={layout}
              />
            ) : (
              <tr key={child.id} data-subrow={child.id}>
                <td className={cn(stickyClass(0, sticky, layout), 'h-9 border-b border-border-primary')} />
                <th
                  scope="row"
                  aria-labelledby={`${child.id}-name`}
                  className={cn(stickyClass(1, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary text-left font-normal')}
                >
                  <div className="flex h-full w-0 min-w-full items-center overflow-hidden px-2 pl-8">
                    <span id={`${child.id}-name`} className="truncate">{child.name}</span>
                  </div>
                </th>
                {showLabel ? (
                  <td className={cn(stickyClass(2, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary px-2')}>
                    <div className="overflow-hidden" style={{ width: layout.label - 16 }}>
                      <Chip>{child.chip}</Chip>
                    </div>
                  </td>
                ) : null}
                {layout.rank > 0 ? <td className={cn(stickyClass(3, sticky, layout), 'h-9 border-b border-border-primary')} /> : null}
                <ValueSeries values={child.values} suffix={child.suffix} displayAxis={displayAxis} span={span} pane={pane} />
              </tr>
            ),
          )
        : null}
    </>
  )
}
