import { useEffect, useRef } from 'react'

interface Frame2CleanPlateLayersProps {
  /** Ref attached to the transparent stove cutout layer (slides from RIGHT) */
  stoveRef: React.RefObject<HTMLCanvasElement | null>
  /** Ref attached to the transparent oven/mixer/plates/holder layer (slides from LEFT) */
  leftItemsRef: React.RefObject<HTMLCanvasElement | null>
}

/**
 * Runtime VFX Clean-Plate Difference Keyer (diagonal-split, hole-filled):
 * Diffs /images/mobile-f2-full-4k.jpg against /images/mobile-f2-base-4k.jpg to extract
 * pure, seamless, ZERO-BOX transparent cutouts:
 *   1) stoveRef     — ENTIRE coral-red gas stove, knobs, hose, sage skillet & green Dutch oven pot
 *   2) leftItemsRef — black mini oven, sky-blue mixer grinder + jar, orange cutlery crock & floral plates
 *
 * Uses the exact diagonal line of the stove's front-left edge so zero corner of the stove
 * ever gets sliced onto the left layer, plus morphological alpha-closing so dark green/black
 * cookware stays 100% solid with zero granite speckle showing through.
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

        const fPx = ctxA.getImageData(0, 0, targetW, targetH).data
        const bPx = ctxB.getImageData(0, 0, targetW, targetH).data

        const totalPx = targetW * targetH
        // Separate raw binary/soft alpha maps so we can close internal holes in dark green pot / black oven
        const stoveAlpha = new Float32Array(totalPx)
        const leftAlpha = new Float32Array(totalPx)

        const lowT = 16
        const highT = 40
        const invRange = 1 / (highT - lowT)

        for (let y = 0; y < targetH; y++) {
          const ny = y / targetH
          if (ny < 0.44 || ny > 0.90) continue

          // Exact diagonal boundary along the coral-red stove's left front edge:
          // (x: 0.375, y: 0.59) -> (x: 0.615, y: 0.77) -> right of this line is STOVE, left is PLATES/MIXER!
          const stoveLeftEdgeX =
            ny <= 0.59
              ? 0.385
              : ny >= 0.77
                ? 0.64
                : 0.375 + ((ny - 0.59) / (0.77 - 0.59)) * (0.615 - 0.375)

          for (let x = 0; x < targetW; x++) {
            const nx = x / targetW
            const pIdx = y * targetW + x
            const idx = pIdx * 4

            const dr = Math.abs(fPx[idx] - bPx[idx])
            const dg = Math.abs(fPx[idx + 1] - bPx[idx + 1])
            const db = Math.abs(fPx[idx + 2] - bPx[idx + 2])
            const diff = Math.max(dr, dg, db) * 0.62 + (dr + dg + db) * 0.2

            // Inside the known dark cookware silhouettes (green Dutch oven, coral stove, black mini oven),
            // allow a gentler difference threshold so dark-on-dark granite never punches holes
            const inGreenPotOrStove =
              nx >= stoveLeftEdgeX && ny >= 0.46 && ny <= 0.785
            const inBlackOven =
              nx >= 0.03 && nx <= 0.30 && ny >= 0.50 && ny <= 0.64

            const localLow = inGreenPotOrStove || inBlackOven ? 10 : lowT
            const localInv = inGreenPotOrStove || inBlackOven ? 1 / 24 : invRange

            if (diff <= localLow) continue

            let a = (diff - localLow) * localInv
            if (a > 1) a = 1
            a = a * a * (3 - 2 * a)

            // Route strictly by diagonal stove edge so zero stove piece ends up on the left layer!
            if (inGreenPotOrStove) {
              stoveAlpha[pIdx] = a
            } else if (nx < stoveLeftEdgeX && nx <= 0.635 && ny >= 0.48 && ny <= 0.895) {
              leftAlpha[pIdx] = a
            }
          }
        }

        // Fast horizontal+vertical hole-closing pass so dark green pot & oven interiors are 100% solid
        const closeHoles = (src: Float32Array): Float32Array => {
          const out = new Float32Array(src)
          const r = 4
          for (let y = r; y < targetH - r; y++) {
            const row = y * targetW
            for (let x = r; x < targetW - r; x++) {
              const p = row + x
              if (src[p] >= 0.92) continue
              // Check if surrounded left+right OR up+down by opaque pixels
              const hasL = src[p - r] > 0.65 || src[p - 2] > 0.65
              const hasR = src[p + r] > 0.65 || src[p + 2] > 0.65
              const hasU = src[p - r * targetW] > 0.65 || src[p - 2 * targetW] > 0.65
              const hasD = src[p + r * targetW] > 0.65 || src[p + 2 * targetW] > 0.65
              if ((hasL && hasR) || (hasU && hasD)) {
                out[p] = 1
              }
            }
          }
          return out
        }

        const solidStoveA = closeHoles(stoveAlpha)
        const solidLeftA = closeHoles(leftAlpha)

        const stoveImgData = new ImageData(targetW, targetH)
        const leftImgData = new ImageData(targetW, targetH)
        const sPx = stoveImgData.data
        const lPx = leftImgData.data

        for (let p = 0; p < totalPx; p++) {
          const i = p * 4
          const sa = solidStoveA[p]
          if (sa > 0.02) {
            sPx[i] = fPx[i]
            sPx[i + 1] = fPx[i + 1]
            sPx[i + 2] = fPx[i + 2]
            sPx[i + 3] = Math.round(sa * 255)
          }
          const la = solidLeftA[p]
          if (la > 0.02) {
            lPx[i] = fPx[i]
            lPx[i + 1] = fPx[i + 1]
            lPx[i + 2] = fPx[i + 2]
            lPx[i + 3] = Math.round(la * 255)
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
        // Silent graceful fallback
      }
    }

    extract()
    return () => {
      cancelled = true
    }
  }, [stoveRef, leftItemsRef])

  return null
}
