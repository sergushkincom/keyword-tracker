import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from './useReducedMotion.ts'

/** Matches the rank-flash transition in index.css. */
export const MOVE_FLASH_MS = 1000

export type MoveFlash = 'on' | 'out' | null

/**
 * 'on' paints the highlight, then 'out' fades it over MOVE_FLASH_MS.
 * Reduced motion holds the highlight and removes it without a fade.
 * The first value does not flash; only a later change does.
 */
export function useMoveFlash(days: number): MoveFlash {
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState<MoveFlash>(null)
  const previousDays = useRef(days)

  useLayoutEffect(() => {
    if (previousDays.current === days) return
    previousDays.current = days
    setPhase('on')
  }, [days])

  useEffect(() => {
    if (phase !== 'on') return
    if (reduced) {
      const timer = window.setTimeout(() => setPhase(null), MOVE_FLASH_MS)
      return () => window.clearTimeout(timer)
    }
    let fadeFrame = 0
    const frame = requestAnimationFrame(() => {
      fadeFrame = requestAnimationFrame(() => setPhase('out'))
    })
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(fadeFrame)
    }
  }, [phase, reduced, days])

  useEffect(() => {
    if (phase !== 'out') return
    const timer = window.setTimeout(() => setPhase(null), MOVE_FLASH_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  return phase
}
