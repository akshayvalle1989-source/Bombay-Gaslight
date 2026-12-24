import { useEffect, useRef } from 'react'

interface Frame2CleanPlateLayersProps {
  /** Ref attached to the transparent stove cutout layer (slides from RIGHT) */
  stoveRef: React.RefObject<HTMLCanvasElement | null>
  /** Ref attached to the transparent oven/mixer/plates/holder layer (slides from LEFT) */
  leftItemsRef: React.RefObject<HTMLCanvasElement | null>
}

/**
 * Runtime VFX Clean-Plate Difference Keyer:
 * Diffs /images/mobile-f2-full-4k.jpg against /images/mobile-f2-base-4k.jpg to extract
 * pure, anti-aliased, ZERO-BOX transparent cutouts for:
 *   1) stoveRef     — coral-red gas stove, sage-green skillet & green Dutch oven pot
 *   2) leftItemsRef — black mini oven, blue mixer grinder + jar, floral plates & orange cutlery crock
 *
 * Wall items, oven mitts, oil bottle, dark granite counter & fluted wood stay 100% static underneath!
 */
export function Frame2CleanPlateLayers({
  stoveRef,
  leftItemsRef,
}: Frame2CleanPlateLayersProps) {
  const readyRef = useRef(false)

  useEffect(() => {
    if (readyRef.current) return
    let cancelled = false

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
      })

    const extract = async () => {
      try {
        const [fullImg, baseImg] = await Promise.all([
          loadImg('/images/mobile-f2-full-4k.jpg'),
          loadImg('/images/mobile-f2-base-4k.jpg'),
        ])
        if (cancelled) return

        const stoveCanvas = stoveRef.current
        const leftCanvas = leftItemsRef.current
        if (!stoveCanvas || !leftCanvas) return

        // Optimal mobile processing width (crisp Retina clarity, fast ~20ms diff!)
        const targetW = Math.min(720, fullImg.naturalWidth || 720)
        const aspect = (fullImg.naturalHeight || 1280) / (fullImg.naturalWidth || 720)
        const targetH = Math.round(targetW * aspect)

        const workA = document.createElement('canvas')
        const workB = document.createElement('canvas')
        workA.width = workB.width = targetW
        workA.height = workB.height = targetH

        const ctxA = workA.getContext('2d', { willReadFrequently: true })
        const ctxB = workB.getContext('2d', { willReadFrequently: true })
        if (!ctxA || !ctxB) return

        ctxA.drawImage(fullImg, 0, 0, targetW, targetH)
        ctxB.drawImage(baseImg, 0, 0, targetW, targetH)

        const fullData = ctxA.getImageData(0, 0, targetW, targetH)
        const baseData = ctxB.getImageData(0, 0, targetW, targetH)

        const fPx = fullData.data
        const bPx = baseData.data

        const stoveImgData = new ImageData(targetW, targetH)
        const leftImgData = new ImageData(targetW, targetH)
        const sPx = stoveImgData.data
        const lPx = leftImgData.data

        // Smooth thresholds tuned for granite texture variance vs vivid cookware/appliances
        const lowT = 22
        const highT = 56
        const invRange = 1 / (highT - lowT)

        for (let y = 0; y < targetH; y++) {
          const ny = y / targetH
          // Strictly ignore upper wall (y < 0.44) & lower wood base (y > 0.90) where nothing movable sits
          const inVerticalBand = ny >= 0.44 && ny <= 0.91

          for (let x = 0; x < targetW; x++) {
            if (!inVerticalBand) continue
            const nx = x / targetW
            const idx = (y * targetW + x) * 4

            const dr = Math.abs(fPx[idx] - bPx[idx])
            const dg = Math.abs(fPx[idx + 1] - bPx[idx + 1])
            const db = Math.abs(fPx[idx + 2] - bPx[idx + 2])
            // Weighted Euclidean-ish perceptual color delta
            const diff = Math.max(dr, dg, db) * 0.6 + (dr + dg + db) * 0.22

            if (diff <= lowT) continue

            let alphaNorm = (diff - lowT) * invRange
            if (alphaNorm > 1) alphaNorm = 1
            // Smoothstep curve for buttery anti-aliased silhouettes
            alphaNorm = alphaNorm * alphaNorm * (3 - 2 * alphaNorm)
            const alphaByte = Math.round(alphaNorm * 255)

            // Exact clean split between LEFT items (oven, mixer + jar, plates + petals, crock)
            // and RIGHT items (coral-red stove, sage skillet, green Dutch oven pot)
            const isLeftZone =
              nx < 0.388 ||
              (ny > 0.68 && nx < 0.625) // Floral plate stack + scattered petals belong to left entrance

            const isStoveZone =
              !isLeftZone && nx >= 0.38 && ny >= 0.45 && ny <= 0.785

            if (isStoveZone) {
              sPx[idx] = fPx[idx]
              sPx[idx + 1] = fPx[idx + 1]
              sPx[idx + 2] = fPx[idx + 2]
              sPx[idx + 3] = alphaByte
            } else if (isLeftZone && nx <= 0.63 && ny >= 0.48 && ny <= 0.90) {
              lPx[idx] = fPx[idx]
              lPx[idx + 1] = fPx[idx + 1]
              lPx[idx + 2] = fPx[idx + 2]
              lPx[idx + 3] = alphaByte
            }
          }
        }

        stoveCanvas.width = leftCanvas.width = targetW
        stoveCanvas.height = leftCanvas.height = targetH

        const sCtx = stoveCanvas.getContext('2d')
        const lCtx = leftCanvas.getContext('2d')
        if (!sCtx || !lCtx) return

        sCtx.putImageData(stoveImgData, 0, 0)
        lCtx.putImageData(leftImgData, 0, 0)
        readyRef.current = true
      } catch {
        // Silent graceful fallback: base + master full image still crossfade cleanly
      }
    }

    extract()
    return () => {
      cancelled = true
    }
  }, [stoveRef, leftItemsRef])

  return null
}
