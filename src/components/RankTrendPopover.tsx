import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { formatDay } from '../lib/dates.ts'
import {
  layoutRankTrend,
  placePopover,
  rankTrendSummary,
  trendAreaPath,
  trendLinePath,
  type TrendDay,
  type TrendPoint,
} from '../lib/rankTrend.ts'

type RankTrendPopoverProps = {
  id: string
  keywordId: string
  name: string
  /** Chronological, oldest first, aligned with `days`. The days on screen. */
  ranks: readonly (number | null)[]
  days: readonly TrendDay[]
  open: boolean
  anchor: RefObject<HTMLElement | null>
}

/**
 * Rank sparkline for one keyword.
 *
 * The soft gradient under the line and the left-to-right draw when the
 * popover opens follow the line charts in evilcharts (MIT):
 * https://github.com/legions-developer/evilcharts
 * This is a small SVG, not that library. Reduced motion skips the draw-in.
 */
export function RankTrendPopover({ id, keywordId, name, ranks, days, open, anchor }: RankTrendPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [placed, setPlaced] = useState<{ top: number; left: number; hidden: boolean } | null>(null)
  const summary = rankTrendSummary(ranks, days)

  useLayoutEffect(() => {
    if (!open) return
    const anchorEl = anchor.current
    if (!anchorEl) return

    const update = () => {
      const el = anchor.current
      const panel = panelRef.current
      if (!el || !panel) return
      const rect = el.getBoundingClientRect()
      const panelRect = panel.getBoundingClientRect()
      const next = placePopover(
        { top: rect.top, bottom: rect.bottom, left: rect.left },
        { width: panelRect.width, height: panelRect.height },
        { width: window.innerWidth, height: window.innerHeight },
      )
      const hidden = nameIsClipped(el)
      setPlaced((current) =>
        current && current.top === next.top && current.left === next.left && current.hidden === hidden
          ? current
          : { ...next, hidden },
      )
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(anchorEl)
    const table = anchorEl.closest('table')
    if (table) observer.observe(table)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, anchor, summary])

  const start = days[0]
  const end = days[days.length - 1]
  const showRange = Boolean(start && end && ranks.some((rank) => rank !== null))

  const card = open
    ? createPortal(
        <div
          ref={panelRef}
          data-rank-trend={keywordId}
          aria-hidden="true"
          className="pointer-events-none fixed z-50 w-60 rounded-card border border-border-primary bg-bg-primary p-3 text-left shadow-overlay"
          style={{
            top: placed?.top ?? 0,
            left: placed?.left ?? 0,
            visibility: placed && !placed.hidden ? 'visible' : 'hidden',
          }}
        >
          <p className="truncate text-cell text-fg-primary">{name}</p>
          <RankSparkline ranks={ranks} days={days} drawKey={summary} />
          {showRange && start && end ? (
            <div className="mt-1 flex justify-between gap-3 text-cell text-fg-quaternary">
              <span>{formatDay(start.iso)}</span>
              {end.iso !== start.iso ? <span>{formatDay(end.iso)}</span> : null}
            </div>
          ) : null}
          <p className="mt-1 text-cell text-fg-secondary">{summary}</p>
        </div>,
        document.body,
      )
    : null

  return (
    <>
      <span id={id} className="sr-only">
        {summary}
      </span>
      {card}
    </>
  )
}

function nameIsClipped(anchor: HTMLElement): boolean {
  const rect = anchor.getBoundingClientRect()
  const scroller = anchor.closest('.tracker-table')
  if (!(scroller instanceof HTMLElement)) return false
  const bounds = scroller.getBoundingClientRect()
  const header = scroller.querySelector('thead')
  const top = header instanceof HTMLElement ? header.getBoundingClientRect().bottom : bounds.top
  return rect.bottom <= top + 1 || rect.top >= bounds.bottom - 1
}

function RankSparkline({
  ranks,
  days,
  drawKey,
}: {
  ranks: readonly (number | null)[]
  days: readonly TrendDay[]
  drawKey: string
}) {
  const gradientId = `rank-trend-${useId().replace(/:/g, '')}`
  const layout = layoutRankTrend(ranks, days)
  const drawable = layout.segments.some((segment) => segment.length >= 1)
  if (!drawable) return null

  const both = Boolean(layout.best && layout.today && layout.best.index === layout.today.index)
  return (
    <div className="rank-trend-draw mt-2" key={drawKey}>
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className="block h-auto w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--fg-brand-primary)" stopOpacity="0.32" />
            <stop offset="72%" stopColor="var(--fg-brand-primary)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--fg-brand-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {layout.segments.map((segment, index) => {
          const area = trendAreaPath(segment, layout.baseline)
          if (!area) return null
          return <path key={`area-${index}`} d={area} fill={`url(#${gradientId})`} />
        })}
        {layout.segments.map((segment, index) => {
          const line = trendLinePath(segment)
          if (!line) return null
          return (
            <path
              key={`line-${index}`}
              d={line}
              fill="none"
              stroke="var(--fg-brand-primary)"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )
        })}
        {both && layout.best ? <TrendMark point={layout.best} kind="both" /> : null}
        {!both && layout.best ? <TrendMark point={layout.best} kind="best" /> : null}
        {!both && layout.today ? <TrendMark point={layout.today} kind="today" /> : null}
      </svg>
    </div>
  )
}

function TrendMark({ point, kind }: { point: TrendPoint; kind: 'best' | 'today' | 'both' }) {
  const today = kind !== 'best'
  return (
    <circle
      cx={point.x}
      cy={point.y}
      r={kind === 'both' ? 4 : 3.25}
      fill={today ? 'var(--fg-brand-primary)' : 'var(--fg-success-primary)'}
      stroke={kind === 'both' ? 'var(--fg-success-primary)' : 'var(--bg-primary)'}
      strokeWidth={kind === 'both' ? 1.75 : 1.5}
      data-mark={kind === 'both' ? 'best today' : kind}
    />
  )
}
