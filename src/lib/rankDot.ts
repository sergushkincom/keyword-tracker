import { rankStep, type RankStep } from './rankColor.ts'

/**
 * Dot diameter in CSS pixels for each rank band.
 * A lower rank number is better, so step 1 is the largest mark.
 * Sizes stay inside a 36px row and a 72px day column.
 */
const DIAMETER: Record<RankStep, number> = {
  1: 12,
  2: 10,
  3: 8,
  4: 6.5,
  5: 5,
  6: 3.5,
}

export function rankDotDiameter(rank: number): number {
  return DIAMETER[rankStep(rank)]
}

export function rankDotDiameterForStep(step: RankStep): number {
  return DIAMETER[step]
}
