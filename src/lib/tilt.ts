/** Pointer tilt, adapted from Motion Primitives Tilt (MIT): https://motion-primitives.com/docs/tilt */

export const TILT_ROTATION = 22

export type TiltBox = {
  left: number
  top: number
  width: number
  height: number
}

export type PointerOffset = {
  /** −0.5 at the left edge, 0.5 at the right edge. */
  x: number
  /** −0.5 at the top edge, 0.5 at the bottom edge. */
  y: number
}

export type TiltAngles = {
  rotateX: number
  rotateY: number
}

function clampHalf(value: number): number {
  return Math.min(0.5, Math.max(-0.5, value))
}

/** Where the pointer sits in the box, as a −0.5…0.5 offset from the centre. */
export function pointerInBox(clientX: number, clientY: number, box: TiltBox): PointerOffset {
  if (box.width <= 0 || box.height <= 0) return { x: 0, y: 0 }
  return {
    x: clampHalf((clientX - box.left) / box.width - 0.5),
    y: clampHalf((clientY - box.top) / box.height - 0.5),
  }
}

/**
 * Map a pointer offset onto rotateX / rotateY.
 * The face under the pointer comes forward, matching Motion Primitives Tilt.
 */
export function tiltFromPointer(offset: PointerOffset, rotationFactor = TILT_ROTATION): TiltAngles {
  return {
    rotateX: offset.y * 2 * rotationFactor,
    rotateY: -offset.x * 2 * rotationFactor,
  }
}

/** Pointer offset as a 0–100% position, for the moving highlight. */
export function highlightPercent(offset: number): number {
  return (clampHalf(offset) + 0.5) * 100
}
