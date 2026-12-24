import { useEffect, useRef } from 'react'

export type WavePoint = readonly [number, number]

interface InteractiveWaveLinesProps {
  /** Optional custom stroke color (defaults to subtle deep blue-slate for light backdrops) */
  strokeColor?: string
  /** Optional extra classes (defaults to behind hero content) */
  className?: string
  /** Optional normalized (0..1) polygon cutouts cleared with native canvas destination-out */
  cutoutPolygons?: readonly (readonly WavePoint[])[]
  /** When true, renders on both mobile and desktop (e.g. inside Preloader) */
  alwaysVisible?: boolean
}

/**
 * Mobile-only interactive diagonal wave lines background inspired by
 * osmo-interactive-wave-lines-background-1440x900.mp4.
 * - Sweeping diagonal hairline curves with gentle continuous sine drift
 * - Smoothly warps/ripples away from touch/pointer drag on mobile
 * - Native canvas destination-out polygon cutouts work reliably across all mobile browsers
 * - Respects prefers-reduced-motion
 */
export function InteractiveWaveLines({
  strokeColor = 'rgba(22, 33, 62, 0.13)',
  className = 'z-0',
  cutoutPolygons,
  alwaysVisible = false,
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

    const draw = () => {
      if (!reducedMotion) {
        time += 0.012
      }

      // Smooth spring lerp toward active touch/pointer
      pointer.x += (pointer.tx - pointer.x) * 0.08
      pointer.y += (pointer.ty - pointer.y) * 0.08
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.06

      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, width, height)

      // Subtle diagonal wave grid matching Osmo reference video
      const spacing = Math.max(26, Math.min(38, width * 0.085))
      const diagExtra = height * 0.52
      const lineCount = Math.ceil((height + diagExtra * 2) / spacing)
      const segments = Math.max(36, Math.ceil(width / 12))

      const px = pointer.x * width
      const py = pointer.y * height
      const radius = Math.max(130, width * 0.42)

      ctx.lineWidth = 1
      ctx.strokeStyle = strokeColor

      for (let i = -2; i < lineCount; i++) {
        const baseY = i * spacing - diagExtra * 0.45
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

          if (s === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }

        ctx.stroke()
      }

      // Erase any wave lines inside cutout polygons cleanly via native destination-out
      if (cutoutPolygons && cutoutPolygons.length > 0) {
        ctx.save()
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fillStyle = '#000000'
        ctx.strokeStyle = '#000000'
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.lineWidth = 8

        for (const poly of cutoutPolygons) {
          if (poly.length < 3) continue
          ctx.beginPath()
          for (let p = 0; p < poly.length; p++) {
            const [nx, ny] = poly[p]
            const cx = nx * width
            const cy = ny * height
            if (p === 0) ctx.moveTo(cx, cy)
            else ctx.lineTo(cx, cy)
          }
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }

        ctx.restore()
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
  }, [strokeColor, cutoutPolygons])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={[
        'pointer-events-none absolute inset-0 h-full w-full',
        alwaysVisible ? '' : 'md:hidden',
        className,
      ].join(' ')}
    />
  )
}
