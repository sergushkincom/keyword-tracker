import { DAY_W } from '../lib/columns.ts'
import { COLUMN_WASH, washFrame, type Span } from '../lib/highlight.ts'
import { displaySpan, type DayColumn } from '../lib/dates.ts'
import { formatSeriesValue, seriesRunLabel } from '../lib/rankLabel.ts'
import { formatRollBody } from '../lib/roll.ts'
import type { Run } from '../lib/runs.ts'
import { cn } from '../lib/cn.ts'
import { RankDots } from './RankDots.tsx'
import { RollingNumber } from './RollingNumber.tsx'

export function Wash({ startIndex, length, span }: { startIndex: number; length: number; span: Span | null }) {
  const frame = washFrame(startIndex, length, span)
  if (!frame) return null
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 z-[1]"
      style={{ left: frame.left, width: frame.width, background: COLUMN_WASH }}
    />
  )
}

type SeriesCellsProps = {
  runs: Run[]
  span: Span | null
  displayAxis: readonly DayColumn[]
  colorize: boolean
  suffix?: string
  collapseLeft?: number
  collapseRight?: number
  animate?: boolean
  rollFrom?: (run: Run) => number | null
  /** Columns outside the open window. They stay in the table so the width can ease shut. */
  skip?: boolean
  /**
   * Visible width of the day pane. When a run is wider than that pane, the
   * number sits at the start of the run so it stays in view.
   */
  pane?: number
}

export function SeriesCells({
  runs,
  span,
  displayAxis,
  colorize,
  suffix,
  collapseLeft,
  collapseRight,
  animate,
  rollFrom,
  skip,
  pane,
}: SeriesCellsProps) {
  return (
    <>
      {runs.map((run) => {
        const collapse =
          run.length === 1 && run.startIndex === collapseLeft
            ? 'left'
            : run.length === 1 && run.startIndex === collapseRight
              ? 'right'
              : null
        const missing = run.value === null
        const fill = missing ? 'rank-empty' : 'rank-plain'
        const drop = collapse !== null
        const { startIso, endIso } = displaySpan(run.startIndex, run.length, displayAxis)
        const label = seriesRunLabel(
          { value: run.value, length: run.length, startIso, endIso },
          { kind: colorize ? 'rank' : 'value', suffix },
        )
        const body = run.value === null ? '' : formatSeriesValue(run.value)
        const source = run.value === null ? null : (rollFrom?.(run) ?? null)
        const from = source !== null && body !== '' && source !== run.value ? formatRollBody(source, body) : undefined
        const leadNumber = pane !== undefined && !skip && pane > 0 && run.length * DAY_W > pane + 8
        return (
          <td
            key={run.startIndex}
            colSpan={run.length}
            data-rank={run.value ?? ''}
            data-drop={drop ? 'true' : undefined}
            data-grid-skip={skip ? 'true' : undefined}
            aria-hidden={skip ? true : undefined}
            inert={skip ? true : undefined}
            className={cn(
              'relative h-9 overflow-hidden border-b border-border-primary p-0',
              collapse === 'left' && 'collapse-left',
              collapse === 'right' && 'collapse-right',
            )}
          >
            <div className="day-fill">
              <span className="sr-only">{label}</span>
              <div
                aria-hidden="true"
                className={cn('rank-face absolute inset-0', fill, drop && 'rank-drop', animate && 'rise-in')}
              />
              {colorize && run.value !== null ? <RankDots rank={run.value} days={run.length} /> : null}
              <Wash startIndex={run.startIndex} length={run.length} span={span} />
              <div
                aria-hidden="true"
                className={cn(
                  'relative z-[2] flex h-full tabular-nums text-fg-primary',
                  missing ? 'items-center justify-center' : 'items-start justify-center pt-px',
                  leadNumber && 'justify-start px-2',
                  animate && 'rise-in',
                )}
              >
                {body === '' ? (
                  missing ? <span className="rank-missing">—</span> : null
                ) : (
                  <span className="rank-figure">
                    <RollingNumber value={body} from={from} suffix={suffix} />
                  </span>
                )}
              </div>
            </div>
          </td>
        )
      })}
    </>
  )
}
