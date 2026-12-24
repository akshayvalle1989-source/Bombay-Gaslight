import { useEffect, useRef } from 'react'

/**
 * Luxury animated golden water ripple & caustic reflection overlay
 * matching the Celine perfume-on-slate water snippet.
 * Positioned strictly below/around the slate slab in mobile Frame 3 so the
 * 4K hammered bronze cookware stays 100% razor-sharp and untouched above.
 */
export function BronzeWaterRipples() {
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
    let t = 0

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

    const draw = () => {
      if (!reducedMotion) {
        t += 0.018
      }

      ctx.clearRect(0, 0, width, height)

      // Subtle dark wet-water pool sheen anchoring the bottom edge beneath the slate slab
      const poolGrad = ctx.createLinearGradient(0, height * 0.14, 0, height)
      poolGrad.addColorStop(0, 'rgba(5, 28, 16, 0)')
      poolGrad.addColorStop(0.45, 'rgba(6, 30, 18, 0.24)')
      poolGrad.addColorStop(1, 'rgba(4, 20, 12, 0.56)')
      ctx.fillStyle = poolGrad
      ctx.fillRect(0, 0, width, height)

      // Additive liquid-gold specular reflections & caustic ripples
      ctx.save()
      ctx.globalCompositeOperation = 'screen'

      const centerX = width * 0.48
      const originY = height * 0.16

      // 1. Expanding elliptical perspective ripples radiating from beneath the slate stone
      const ringCount = 5
      for (let i = 0; i < ringCount; i++) {
        const phase = ((t * 0.22 + i / ringCount) % 1)
        const ease = 1 - Math.pow(1 - phase, 2)
        const rx = width * (0.28 + ease * 0.58)
        const ry = height * (0.14 + ease * 0.62)
        const alpha = Math.sin(phase * Math.PI) * 0.34

        ctx.beginPath()
        ctx.ellipse(centerX, originY + ease * height * 0.24, rx, ry, 0, 0.18, Math.PI - 0.18)
        ctx.lineWidth = 1.6 + (1 - phase) * 2.2
        ctx.strokeStyle = `rgba(255, 212, 122, ${alpha.toFixed(3)})`
        ctx.stroke()

        // Secondary crisp warm-amber inner caustic line
        ctx.beginPath()
        ctx.ellipse(
          centerX + Math.sin(t + i) * 5,
          originY + ease * height * 0.24 + 3,
          rx * 0.94,
          ry * 0.92,
          0,
          0.32,
          Math.PI - 0.32
        )
        ctx.lineWidth = 1.0
        ctx.strokeStyle = `rgba(244, 178, 76, ${(alpha * 0.65).toFixed(3)})`
        ctx.stroke()
      }

      // 2. Shimmering golden horizontal water-reflection streaks (matching Celine snippet)
      const bandCount = 12
      for (let b = 0; b < bandCount; b++) {
        const v = (b + 0.5) / bandCount
        const y = height * (0.22 + v * 0.72)
        const drift = Math.sin(t * 1.45 + b * 1.13) * (width * 0.08)
        const segW = width * (0.18 + Math.sin(t * 0.9 + b * 2.1) * 0.08 + v * 0.16)
        const segX =
          (b % 2 === 0 ? width * 0.28 : width * 0.66) + drift
        const alpha = (0.08 + Math.pow(Math.sin(t * 1.8 + b * 0.95) * 0.5 + 0.5, 2) * 0.22) * (0.55 + v * 0.45)

        const g = ctx.createLinearGradient(segX - segW / 2, y, segX + segW / 2, y)
        g.addColorStop(0, 'rgba(255, 210, 120, 0)')
        g.addColorStop(0.5, `rgba(255, 222, 146, ${alpha.toFixed(3)})`)
        g.addColorStop(1, 'rgba(255, 210, 120, 0)')

        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(segX, y, segW / 2, 1.8 + v * 2.2, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      // 3. Soft shimmering central bronze reflection glow pooled directly under the front corner
      const glowPulse = 0.2 + Math.sin(t * 1.2) * 0.06
      const centerGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.56,
        4,
        width * 0.5,
        height * 0.56,
        width * 0.36
      )
      centerGlow.addColorStop(0, `rgba(255, 214, 126, ${glowPulse.toFixed(3)})`)
      centerGlow.addColorStop(0.55, `rgba(218, 152, 62, ${(glowPulse * 0.42).toFixed(3)})`)
      centerGlow.addColorStop(1, 'rgba(218, 152, 62, 0)')
      ctx.fillStyle = centerGlow
      ctx.fillRect(0, 0, width, height)

      ctx.restore()

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw)
      }
    }

    resize()
    draw()
    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[27%] w-full"
      style={{
        WebkitMaskImage:
          'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 18%, black 42%, black 100%)',
        maskImage:
          'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 18%, black 42%, black 100%)',
      }}
    />
  )
}
