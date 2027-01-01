import type { EventColor } from '../data/events.ts'
import { DISPLAY_AXIS, barSegments, displaySpan, formatRange, type DateSegment, type DayColumn } from '../lib/dates.ts'
import { eventSpanLabel, spanWithDuration } from '../lib/rankLabel.ts'
import { type ColumnLayout, stickyClass } from '../lib/columns.ts'
import type { Span } from '../lib/highlight.ts'
import { cn } from '../lib/cn.ts'
import { EventBar } from './EventBar.tsx'
import { Wash } from './RankCell.tsx'

type EventRowProps = {
  name: string
  label: string
  color: EventColor
  displayAxis: readonly DayColumn[]
  startDate: string
  endDate: string
  span: Span | null
  scrolled: boolean
  animate?: boolean
  onAnimated?: () => void
  indent?: boolean
  chip?: string
  layout: ColumnLayout
}

export function EventRow({
  name,
  label,
  color,
  displayAxis,
  startDate,
  endDate,
  span,
  scrolled,
  animate,
  onAnimated,
  indent,
  chip,
  layout,
}: EventRowProps) {
  const hiddenAxis = DISPLAY_AXIS.slice(displayAxis.length)
  const range = formatRange(startDate, endDate)
  const sticky = { scrolled, tone: 'primary' as const }

  function cells(axis: readonly DayColumn[], skip: boolean) {
    return barSegments(startDate, endDate, axis).map((segment) => (
      <SegmentCell
        key={`${skip ? 'h' : 'v'}-${segment.startIndex}`}
        segment={segment}
        axis={axis}
        name={name}
        label={label}
        color={color}
        range={range}
        span={skip ? null : span}
        animate={skip ? false : animate}
        skip={skip}
      />
    ))
  }

  return (
    <tr data-event={name}>
      <td className={cn(stickyClass(0, sticky, layout), 'h-9 border-b border-border-primary')} />
      <th scope="row" className={cn(stickyClass(1, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary text-left font-normal')}>
        <div className={cn('flex h-full w-0 min-w-full items-center overflow-hidden px-2', indent && 'pl-8', animate && 'rise-in')} onAnimationEnd={onAnimated}>
          <span className="truncate">{name}</span>
        </div>
      </th>
      {layout.label > 0 ? (
        <td className={cn(stickyClass(2, sticky, layout), 'h-9 overflow-hidden border-b border-border-primary px-2')}>
          {chip ? (
            <div className="overflow-hidden" style={{ width: layout.label - 16 }}>
              <span className="inline-flex h-5 items-center rounded-chip bg-bg-tertiary px-1 text-cell text-fg-secondary">{chip}</span>
            </div>
          ) : null}
        </td>
      ) : null}
      {layout.rank > 0 ? <td className={cn(stickyClass(3, sticky, layout), 'h-9 border-b border-border-primary')} /> : null}
      {cells(displayAxis, false)}
      {cells(hiddenAxis, true)}
    </tr>
  )
}

function SegmentCell({
  segment,
  axis,
  name,
  label,
  color,
  range,
  span,
  animate,
  skip,
}: {
  segment: DateSegment
  axis: readonly DayColumn[]
  name: string
  label: string
  color: EventRowProps['color']
  range: string
  span: EventRowProps['span']
  animate?: boolean
  skip: boolean
}) {
  const { startIso, endIso } = displaySpan(segment.startIndex, segment.length, axis)
  return (
    <td
      colSpan={segment.length}
      data-grid-skip={skip ? 'true' : undefined}
      aria-hidden={skip ? true : undefined}
      inert={skip ? true : undefined}
      className="relative h-9 overflow-hidden border-b border-border-primary p-0"
    >
      <div className="day-fill">
        {segment.kind === 'bar' ? (
          <>
            <span className="sr-only">{eventSpanLabel(name, startIso, endIso, segment.length)}</span>
            <div aria-hidden="true" className={cn('h-full p-1', animate && 'rise-in')}>
              <EventBar
                color={color}
                label={label}
                length={segment.length}
                tooltip={
                  <>
                    <span className="block">{name}</span>
                    <span className="block">{range}</span>
                  </>
                }
              />
            </div>
          </>
        ) : (
          <>
            <span className="sr-only">{`No event, ${spanWithDuration(startIso, endIso, segment.length)}`}</span>
            <div aria-hidden="true" className={cn('absolute inset-0 flex items-center justify-center text-fg-quaternary', animate && 'rise-in')}>
              —
            </div>
          </>
        )}
        <Wash startIndex={segment.startIndex} length={segment.length} span={span} />
      </div>
    </td>
  )
}
