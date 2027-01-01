import { rankDotDiameter } from '../lib/rankDot.ts'

type RankDotsProps = {
  rank: number
  days: number
}

/**
 * One ink dot per day in the run. Size follows the rank band.
 * Each day gets its own SVG so a stretched column cannot squash the circle.
 * Paper Shaders was a visual reference only.
 */
export function RankDots({ rank, days }: RankDotsProps) {
  const diameter = rankDotDiameter(rank)
  const radius = diameter / 2
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] flex text-fg-primary">
      {Array.from({ length: days }, (_, index) => (
        <svg key={index} className="h-full min-w-0 flex-1" viewBox="0 0 72 36" preserveAspectRatio="xMidYMid meet">
          <circle cx="36" cy="27.5" r={radius} fill="currentColor" />
        </svg>
      ))}
    </div>
  )
}
