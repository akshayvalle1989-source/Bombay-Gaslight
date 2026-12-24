import { useEffect, useRef } from 'react'

interface VideoWatermarkHealProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
}

/**
 * Seamlessly heals the small bottom-right Gemini sparkle watermark in
 * mobile-f3-bronze-1080p.mp4 by cloning adjacent live water pixels every frame
 * inside a soft feathered radial canvas patch (zero cropping, full 1080p quality).
 */
export function VideoWatermarkHeal({ videoRef }: VideoWatermarkHealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const patchW = 96
    const patchH = 96
    canvas.width = patchW
    canvas.height = patchH

    // Normalized source coordinates inside the 9:16 video frame (clean emerald water just to the left/bottom of sparkle)
    const draw = () => {
      const video = videoRef.current
      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const vw = video.videoWidth
        const vh = video.videoHeight

        // Clean adjacent green/water region just left of the sparkle (matches across 00:00 -> end)
        const srcX = vw * 0.64
        const srcY = vh * 0.87
        const srcW = vw * 0.095
        const srcH = vh * 0.058

        ctx.clearRect(0, 0, patchW, patchH)
        ctx.save()

        // Draw live cloned emerald water pixels
        ctx.drawImage(video, srcX, srcY, srcW, srcH, 0, 0, patchW, patchH)

        // Feathered radial mask so edges blend seamlessly into surrounding emerald water
        ctx.globalCompositeOperation = 'destination-in'
        const grad = ctx.createRadialGradient(
          patchW / 2,
          patchH / 2,
          patchW * 0.2,
          patchW / 2,
          patchH / 2,
          patchW * 0.49
        )
        grad.addColorStop(0, 'rgba(0,0,0,1)')
        grad.addColorStop(0.7, 'rgba(0,0,0,0.96)')
        grad.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, patchW, patchH)

        ctx.restore()
      }

      rafId = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(rafId)
    }
  }, [videoRef])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute z-[2] -translate-x-1/2 -translate-y-1/2"
      style={{
        left: '83.2%',
        top: '89.2%',
        width: '12.5%',
        height: '7.2%',
      }}
    />
  )
}
