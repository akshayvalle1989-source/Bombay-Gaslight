import { useEffect, useRef } from 'react'

interface VideoWatermarkHealProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  /** Normalized CSS positioning & video sample overrides (defaults match mobile 9:16 clip) */
  patchLeft?: string
  patchTop?: string
  patchWidth?: string
  patchHeight?: string
  srcXRatio?: number
  srcYRatio?: number
  srcWRatio?: number
  srcHRatio?: number
}

/**
 * Seamlessly heals the small bottom-right Gemini sparkle watermark in
 * bronze cookware videos by cloning adjacent live pixels every frame
 * inside a soft feathered radial canvas patch (zero cropping, full resolution).
 */
export function VideoWatermarkHeal({
  videoRef,
  patchLeft = '83.2%',
  patchTop = '89.2%',
  patchWidth = '12.5%',
  patchHeight = '7.2%',
  srcXRatio = 0.64,
  srcYRatio = 0.87,
  srcWRatio = 0.095,
  srcHRatio = 0.058,
}: VideoWatermarkHealProps) {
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

    const draw = () => {
      const video = videoRef.current
      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const vw = video.videoWidth
        const vh = video.videoHeight

        const srcX = vw * srcXRatio
        const srcY = vh * srcYRatio
        const srcW = vw * srcWRatio
        const srcH = vh * srcHRatio

        ctx.clearRect(0, 0, patchW, patchH)
        ctx.save()

        ctx.drawImage(video, srcX, srcY, srcW, srcH, 0, 0, patchW, patchH)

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
  }, [videoRef, srcXRatio, srcYRatio, srcWRatio, srcHRatio])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute z-[2] -translate-x-1/2 -translate-y-1/2"
      style={{
        left: patchLeft,
        top: patchTop,
        width: patchWidth,
        height: patchHeight,
      }}
    />
  )
}
