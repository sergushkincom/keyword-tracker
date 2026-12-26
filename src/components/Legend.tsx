import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { timeframeLabel } from '../lib/dates.ts'
import { RAMP } from '../lib/rankColor.ts'
import { placePopover } from '../lib/rankTrend.ts'
import { cn } from '../lib/cn.ts'

const STEPS = [1, 2, 3, 4, 5, 6] as const
const TICKS = ['1', '5', '15', '40', '70', '100+']

export function Legend({ days }: { days: number }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const popupId = useId()
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null)
  const open = hovered || pinned

  // The legend sits in a table row that clips its content, so the popup is drawn on the page and placed by hand.
  useLayoutEffect(() => {
    const anchor = rootRef.current?.getBoundingClientRect()
    const popup = popupRef.current?.getBoundingClientRect()
    if (!open || !anchor || !popup) return
    setPlace(
      placePopover(
        { top: anchor.top, bottom: anchor.bottom, left: anchor.right - popup.width },
        { width: popup.width, height: popup.height },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    )
  }, [open])
  const prefix = RAMP === 'trafficLight' ? 'rank-tl' : 'rank-seq'

  useEffect(() => {
    if (!open) return
    const close = () => {
      setHovered(false)
      setPinned(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && (rootRef.current?.contains(event.target) || popupRef.current?.contains(event.target))) return
      close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  // A tap also fires mouse-enter, so only a real mouse opens it on hover. A click or a tap pins it.
  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onBlur={() => setPinned(false)}
    >
      <button
        type="button"
        className="flex items-center gap-1 rounded-chip text-cell text-fg-secondary"
        aria-label="Position 1 100+, what it means"
        aria-expanded={open}
        aria-describedby={open ? popupId : undefined}
        onClick={() => setPinned((current) => !current)}
      >
        <span>Position</span>
        <span className="text-fg-tertiary">1</span>
        {STEPS.map((step) => (
          <span key={step} className={cn('h-3 w-3 rounded-chip', `${prefix}-${step}`)} />
        ))}
        <span className="text-fg-tertiary">100+</span>
      </button>
      {open
        ? createPortal(
            <div
              ref={popupRef}
              id={popupId}
              className="fixed z-50 w-80 max-w-[calc(100vw-16px)] rounded-card border border-border-primary bg-bg-primary p-3 text-fg-primary shadow-overlay"
              style={{ top: place?.top ?? 0, left: place?.left ?? 0, visibility: place ? 'visible' : 'hidden' }}
            >
              <p>Definition: Amazon position</p>
              <p className="mt-2 text-cell text-fg-secondary">
                Where the product appears in Amazon search results for a keyword. Position 1 is the first result, so a lower number is better.
              </p>
              <p className="mt-2 text-cell text-fg-secondary">
                100+ means it is below the first hundred results. A hatched cell means there is no position for that day.
              </p>
              <p className="mt-2 text-cell text-fg-tertiary">Timeframe: {timeframeLabel(days)}</p>
              <div className="mt-3 flex h-2 overflow-hidden rounded-chip">
                {STEPS.map((step) => (
                  <div key={step} className={cn('h-full flex-1', `${prefix}-${step}`)} />
                ))}
              </div>
              <div className="mt-1 flex justify-between text-cell text-fg-tertiary">
                {TICKS.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
