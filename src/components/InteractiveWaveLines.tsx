import { useEffect, useRef } from 'react'

export interface WaveObstacle {
  /** Normalized horizontal center (0..1) */
  cx: number
  /** Normalized vertical center (0..1) */
  cy: number
  /** Normalized horizontal radius (0..1) */
  rx: number
  /** Normalized vertical radius (0..1) */
  ry: number
}

interface InteractiveWaveLinesProps {
  /** Optional custom stroke color (defaults to subtle deep blue-slate for light backdrops) */
  strokeColor?: string
  /** Optional extra classes (defaults to behind hero content) */
  className?: string
  /** Optional elliptical regions that wave lines smoothly bend around instead of crossing */
  obstacles?: WaveObstacle[]
}

/**
 * Mobile-only interactive diagonal wave lines background inspired by
 * osmo-interactive-wave-lines-background-1440x900.mp4.
 * - Sweeping diagonal hairline curves with gentle continuous sine drift
 * - Smoothly warps/ripples away from touch/pointer drag on mobile
 * - Optional obstacle streamline deflection so lines flow completely around hero subjects
 * - Respects prefers-reduced-motion
 */
export function InteractiveWaveLines({
  strokeColor = 'rgba(22, 33, 62, 0.13)',
  className = 'z-0',
  obstacles,
}: InteractiveWaveLinesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let rafId = 0
    let time = 0

    // Smoothed pointer/touch attractor
    const pointer = {
      x: 0.5,
      y: 0.35,
      tx: 0.5,
      ty: 0.35,
      strength: 0,
      targetStrength: 0,
    }

    const resize = () => {
      const parent = canvas.parentElement
      const rect = parent ? parent.getBoundingClientRect() : canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.tx = (e.clientX - rect.left) / Math.max(width, 1)
      pointer.ty = (e.clientY - rect.top) / Math.max(height, 1)
      pointer.targetStrength = 1
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!e.touches.length) return
      const touch = e.touches[0]
      const rect = canvas.getBoundingClientRect()
      pointer.tx = (touch.clientX - rect.left) / Math.max(width, 1)
      pointer.ty = (touch.clientY - rect.top) / Math.max(height, 1)
      pointer.targetStrength = 1
    }

    const onPointerEnd = () => {
      pointer.targetStrength = 0
    }

    const hasObstacles = Boolean(obstacles && obstacles.length > 0)

    const deflectAroundObstacles = (
      x: number,
      y: number,
      lineDirs: number[]
    ): number => {
      if (!obstacles || obstacles.length === 0) return y
      let outY = y

      for (let k = 0; k < obstacles.length; k++) {
        const obs = obstacles[k]
        const ocx = obs.cx * width
        const ocy = obs.cy * height
        const orx = obs.rx * width
        const ory = obs.ry * height

        const nx = (x - ocx) / orx
        if (Math.abs(nx) >= 1.38) continue

        // Smooth horizontal bell taper so streamlines start bending gracefully before reaching the subject
        const horizEnv = Math.exp(-nx * nx * 1.45)
        const ny = (outY - ocy) / ory

        // Hard envelope height at this X coordinate for the obstacle
        const insideSpan = Math.max(0, 1 - nx * nx * 0.92)
        const targetClearY = Math.sqrt(insideSpan) * ory * 1.08

        // Consistent per-line side choice prevents any single line from jumping through the stove
        const dir = lineDirs[k]
        const softField = Math.exp(-ny * ny * 0.48) * horizEnv * ory * 0.95

        outY += dir * softField

        if (Math.abs(nx) < 1.04) {
          if (dir < 0 && outY > ocy - targetClearY) {
            outY = ocy - targetClearY
          } else if (dir > 0 && outY < ocy + targetClearY) {
            outY = ocy + targetClearY
          }
        }
      }

      return outY
    }

    const draw = () => {
      if (!reducedMotion) {
        time += 0.012
      }

      // Smooth spring lerp toward active touch/pointer
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.06

      ctx.clearRect(0, 0, width, height)

      // Subtle diagonal wave grid matching Osmo reference video
      const spacing = Math.max(26, Math.min(38, width * 0.085))
      const diagExtra = height * 0.52
      const lineCount = Math.ceil((height + diagExtra * 2) / spacing)
      const segments = Math.max(hasObstacles ? 68 : 36, Math.ceil(width / (hasObstacles ? 7 : 12)))

      const px = pointer.x * width
      const py = pointer.y * height
      const radius = Math.max(130, width * 0.42)

      ctx.lineWidth = 1
      ctx.strokeStyle = strokeColor

      for (let i = -2; i < lineCount; i++) {
        const baseY = i * spacing - diagExtra * 0.45

        // Compute which side (above/below) this entire line passes around each obstacle
        const lineDirs = hasObstacles && obstacles
          ? obstacles.map((obs) => {
              const centerY = baseY - obs.cx * (height * 0.42)
              return centerY >= obs.cy * height ? 1 : -1
            })
          : []

        ctx.beginPath()

        for (let s = 0; s <= segments; s++) {
          const u = s / segments
          const x = u * width
          // Diagonal sweep (bottom-left -> top-right) + gentle organic sine undulation
          const slopeOffset = -u * (height * 0.42)
          const wave =
            Math.sin(u * Math.PI * 2.1 + time + i * 0.34) * 14 +
            Math.cos(u * Math.PI * 3.6 - time * 0.7 + i * 0.18) * 5

          let y = baseY + slopeOffset + wave

          // Interactive ripple push from pointer / touch
          if (pointer.strength > 0.01) {
            const dx = x - px
            const dy = y - py
            const dist = Math.hypot(dx, dy)
            if (dist < radius) {
              const influence = Math.pow(1 - dist / radius, 2) * pointer.strength
              const ripple = Math.sin(dist * 0.045 - time * 4) * 12
              y += ((dy >= 0 ? 1 : -1) * 26 + ripple) * influence
            }
          }

          // Streamline deflection so lines gracefully flow AROUND the stove, flame, hose & lighter
          if (hasObstacles) {
            y = deflectAroundObstacles(x, y, lineDirs)
          }

          if (s === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }

        ctx.stroke()
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw)
      }
    }

    resize()
    draw()

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('pointerup', onPointerEnd, { passive: true })
    window.addEventListener('touchend', onPointerEnd, { passive: true })
    window.addEventListener('pointerleave', onPointerEnd, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('touchend', onPointerEnd)
      window.removeEventListener('pointerleave', onPointerEnd)
    }
  }, [strokeColor, obstacles])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={[
        'pointer-events-none absolute inset-0 h-full w-full md:hidden',
        className,
      ].join(' ')}
    />
  )
}
