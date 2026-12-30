import { useEffect, useId, useRef } from 'react'
import { highlightPercent, pointerInBox, tiltFromPointer } from '../lib/tilt.ts'
import { useReducedMotion } from '../lib/useReducedMotion.ts'

type Spring = { value: number; velocity: number }

function stepSpring(spring: Spring, target: number, dt: number) {
  const stiffness = 210
  const damping = 22
  const acceleration = -stiffness * (spring.value - target) - damping * spring.velocity
  spring.velocity += acceleration * dt
  spring.value += spring.velocity * dt
}

function settled(spring: Spring, target: number) {
  return Math.abs(spring.value - target) < 0.001 && Math.abs(spring.velocity) < 0.001
}

/**
 * Cream pump bottle for the product card.
 *
 * The 3D tilt follows Motion Primitives Tilt (MIT):
 * https://motion-primitives.com/docs/tilt
 * https://github.com/ibelick/motion-primitives
 * This is a small pointer spring, not that library. Reduced motion keeps
 * the bottle still and leaves a fixed highlight.
 */
export function ProductBottle() {
  const reduced = useReducedMotion()
  const tileRef = useRef<HTMLDivElement>(null)
  const bottleRef = useRef<HTMLDivElement>(null)
  const uid = useId().replace(/:/g, '')

  useEffect(() => {
    const tile = tileRef.current
    const bottle = bottleRef.current
    if (!tile || !bottle) return

    const rest = { x: -0.12, y: -0.18 }
    tile.style.setProperty('--hx', `${highlightPercent(rest.x)}%`)
    tile.style.setProperty('--hy', `${highlightPercent(rest.y)}%`)
    bottle.style.transform = 'perspective(180px) rotateX(0deg) rotateY(0deg)'

    if (reduced) return

    const pose = {
      x: { value: 0, velocity: 0 } satisfies Spring,
      y: { value: 0, velocity: 0 } satisfies Spring,
      hx: { value: rest.x, velocity: 0 } satisfies Spring,
      hy: { value: rest.y, velocity: 0 } satisfies Spring,
    }
    const target = { x: 0, y: 0, hx: rest.x, hy: rest.y }
    let frame = 0
    let last = 0
    let hovering = false

    const paint = () => {
      const tilt = tiltFromPointer({ x: pose.x.value, y: pose.y.value })
      bottle.style.transform = `perspective(180px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`
      tile.style.setProperty('--hx', `${highlightPercent(pose.hx.value)}%`)
      tile.style.setProperty('--hy', `${highlightPercent(pose.hy.value)}%`)
    }

    const tick = (now: number) => {
      const dt = last === 0 ? 1 / 60 : Math.min(0.032, (now - last) / 1000)
      last = now
      stepSpring(pose.x, target.x, dt)
      stepSpring(pose.y, target.y, dt)
      stepSpring(pose.hx, target.hx, dt)
      stepSpring(pose.hy, target.hy, dt)
      paint()
      const moving =
        hovering ||
        !settled(pose.x, target.x) ||
        !settled(pose.y, target.y) ||
        !settled(pose.hx, target.hx) ||
        !settled(pose.hy, target.hy)
      if (moving) frame = requestAnimationFrame(tick)
      else {
        frame = 0
        last = 0
      }
    }

    const start = () => {
      if (frame === 0) frame = requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      const offset = pointerInBox(event.clientX, event.clientY, tile.getBoundingClientRect())
      hovering = true
      target.x = offset.x
      target.y = offset.y
      target.hx = offset.x
      target.hy = offset.y
      start()
    }

    const onLeave = () => {
      hovering = false
      target.x = 0
      target.y = 0
      target.hx = rest.x
      target.hy = rest.y
      start()
    }

    tile.addEventListener('pointermove', onMove)
    tile.addEventListener('pointerleave', onLeave)
    tile.addEventListener('pointercancel', onLeave)
    return () => {
      tile.removeEventListener('pointermove', onMove)
      tile.removeEventListener('pointerleave', onLeave)
      tile.removeEventListener('pointercancel', onLeave)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [reduced])

  return (
    <div ref={tileRef} className="product-tile" aria-hidden="true">
      <div ref={bottleRef} className="product-bottle">
        <CreamBottleSvg uid={uid} />
      </div>
      <div className="product-shine" />
    </div>
  )
}

function CreamBottleSvg({ uid }: { uid: string }) {
  const body = `${uid}-body`
  const bodyShade = `${uid}-shade`
  const cream = `${uid}-cream`
  const pump = `${uid}-pump`
  const collar = `${uid}-collar`
  const label = `${uid}-label`
  const glass = `${uid}-glass`

  return (
    <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
      <defs>
        <linearGradient id={body} x1="16" y1="20" x2="48" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-glass)" />
          <stop offset="0.42" stopColor="var(--product-cream)" />
          <stop offset="1" stopColor="var(--product-glass-deep)" />
        </linearGradient>
        <linearGradient id={bodyShade} x1="17" y1="22" x2="47" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-glass-shade)" stopOpacity="0.72" />
          <stop offset="0.22" stopColor="var(--product-glass-shade)" stopOpacity="0.08" />
          <stop offset="0.7" stopColor="var(--product-shine)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--product-glass-shade)" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={cream} x1="32" y1="28" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-fill)" />
          <stop offset="1" stopColor="var(--product-fill-deep)" />
        </linearGradient>
        <linearGradient id={pump} x1="20" y1="5" x2="42" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-pump)" />
          <stop offset="1" stopColor="var(--product-pump-shade)" />
        </linearGradient>
        <linearGradient id={collar} x1="24" y1="16" x2="40" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-collar-deep)" />
          <stop offset="0.38" stopColor="var(--product-collar-light)" />
          <stop offset="1" stopColor="var(--product-collar)" />
        </linearGradient>
        <linearGradient id={label} x1="22" y1="33" x2="42" y2="47" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-label)" />
          <stop offset="1" stopColor="var(--product-label-deep)" />
        </linearGradient>
        <linearGradient id={glass} x1="24" y1="22" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--product-shine)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--product-shine)" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <ellipse cx="32" cy="57.4" rx="15.2" ry="2.5" fill="var(--product-shadow)" opacity="0.34" />

      <path
        d="M20.6 22.4c0-2 3.8-3.4 11.4-3.4s11.4 1.4 11.4 3.4l1.8 28.1c.3 3.6-4.8 5.8-13.2 5.8s-13.5-2.2-13.2-5.8L20.6 22.4Z"
        fill={`url(#${body})`}
        stroke="var(--product-glass-shade)"
        strokeWidth="0.55"
        strokeOpacity="0.45"
      />
      <path
        d="M22.2 31.6c.2 7.4.5 14 .7 18.4.2 2.6 3.8 4.2 9.1 4.2s8.9-1.6 9.1-4.2c.2-4.4.5-11 .7-18.4H22.2Z"
        fill={`url(#${cream})`}
      />
      <path
        d="M20.6 22.4c0-2 3.8-3.4 11.4-3.4s11.4 1.4 11.4 3.4l1.8 28.1c.3 3.6-4.8 5.8-13.2 5.8s-13.5-2.2-13.2-5.8L20.6 22.4Z"
        fill={`url(#${bodyShade})`}
      />

      <rect x="22.4" y="34.4" width="19.2" height="12.6" rx="1.8" fill={`url(#${label})`} />
      <rect x="24.6" y="36.8" width="14.8" height="1.35" rx="0.65" fill="var(--product-label-ink)" opacity="0.42" />
      <rect x="26.2" y="40" width="11.6" height="1.05" rx="0.5" fill="var(--product-label-ink)" opacity="0.26" />
      <rect x="27.4" y="42.6" width="9.2" height="1.05" rx="0.5" fill="var(--product-label-ink)" opacity="0.2" />

      <path
        d="M24.4 24.2c.5 9.6.8 19.2 1 26.6"
        stroke={`url(#${glass})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      <rect x="27.6" y="17.6" width="8.8" height="3.8" rx="1.1" fill="var(--product-glass-deep)" />
      <rect x="25.1" y="15.6" width="13.8" height="3.6" rx="1.2" fill={`url(#${collar})`} />
      <rect x="29.7" y="11.2" width="4.6" height="4.8" rx="1" fill="var(--product-pump-shade)" />

      <path
        d="M21.2 8.4c0-1.7 1.5-3 3.5-3h11.4c1.7 0 3.1 1.1 3.1 2.5v2.2c0 1.3-1.2 2.4-2.8 2.4h-8.2c-.4 0-.7.1-1 .4l-3.3 2.15c-.72.46-1.7-.06-1.7-1.02V8.4Z"
        fill={`url(#${pump})`}
        stroke="var(--product-pump-shade)"
        strokeWidth="0.45"
      />
      <path
        d="M23.4 6.5h11.6c1 0 1.8.55 1.8 1.3"
        stroke="var(--product-shine)"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.85"
      />
      <ellipse cx="21.15" cy="13.55" rx="1.15" ry="0.85" fill="var(--product-pump-shade)" />
    </svg>
  )
}
