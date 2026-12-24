import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { InteractiveWaveLines } from './InteractiveWaveLines'

interface PreloaderProps {
  /** Called once the angled chevron curtain finishes opening so the site is interactive */
  onComplete: () => void
}

/**
 * Deterministic distressed speckle SVG mask matching the Cabernet Sauvignon stamp
 * texture. Applied via CSS mask-image so holes are genuinely transparent—revealing
 * the cream backdrop early and the green chevron curtain once it rises.
 */
const DISTRESS_MASK_URI = (() => {
  let seed = 421945
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const specks: string[] = []
  for (let i = 0; i < 340; i++) {
    const cx = (rand() * 400).toFixed(1)
    const cy = (rand() * 200).toFixed(1)
    const isChip = rand() > 0.85
    const rx = (isChip ? 1.8 + rand() * 3.8 : 0.7 + rand() * 1.6).toFixed(1)
    const ry = (isChip ? 1.3 + rand() * 3.2 : 0.6 + rand() * 1.4).toFixed(1)
    const rot = (i * 41) % 180
    specks.push(
      `<ellipse cx='${cx}' cy='${cy}' rx='${rx}' ry='${ry}' transform='rotate(${rot} ${cx} ${cy})'/>`
    )
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200' viewBox='0 0 400 200'><rect width='400' height='200' fill='white'/><g fill='black'>${specks.join('')}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})()

/**
 * Runtime luma-keyed Ionic Greek pillar cutout:
 * Converts pure #000000 black background of /images/ionic-pillar-cream.jpg to TRUE
 * transparent alpha so there is zero black/white box regardless of CSS stacking contexts
 * (GSAP transforms/opacity) on desktop Chrome, Safari, Firefox, and mobile.
 */
function IonicPillarCutout({
  variant,
  flipped = false,
}: {
  variant: 'dark' | 'light'
  flipped?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) return
      const canvas = canvasRef.current
      if (!canvas) return
      const w = img.naturalWidth
      const h = img.naturalHeight
      if (!w || !h) return

      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return

      ctx.drawImage(img, 0, 0, w, h)
      const imgData = ctx.getImageData(0, 0, w, h)
      const px = imgData.data

      // Target tint for dark variant over initial cream backdrop: Cabernet burgundy (#741c32)
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i]
        const g = px[i + 1]
        const b = px[i + 2]
        const maxC = Math.max(r, g, b)

        if (maxC <= 12) {
          px[i + 3] = 0
          continue
        }

        // Smooth edge alpha transition right out of pure black
        const alphaNorm = maxC < 38 ? (maxC - 12) / 26 : 1
        const smoothA = alphaNorm * alphaNorm * (3 - 2 * alphaNorm)
        px[i + 3] = Math.round(smoothA * 255)

        if (variant === 'dark') {
          // Map cream luminance (0..1) into sculpted Cabernet burgundy shading
          const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255
          const shade = 0.42 + lum * 0.68
          px[i] = Math.min(255, Math.round(116 * shade))
          px[i + 1] = Math.min(255, Math.round(28 * shade))
          px[i + 2] = Math.min(255, Math.round(50 * shade))
        }
      }

      ctx.putImageData(imgData, 0, 0)
    }
    img.src = '/images/ionic-pillar-cream.jpg'
    return () => {
      cancelled = true
    }
  }, [variant])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block w-auto shrink-0 select-none pointer-events-none"
      style={{
        height: '2.25em',
        aspectRatio: '2 / 3',
        marginLeft: flipped ? '-0.34em' : '-0.36em',
        marginRight: flipped ? '-0.36em' : '-0.34em',
        transform: flipped ? 'scaleX(-1)' : undefined,
      }}
    />
  )
}

function WordmarkLockup({
  color,
  variant,
}: {
  color: string
  variant: 'dark' | 'light'
}) {
  const maskStyle: React.CSSProperties = {
    color,
    fontFamily: 'var(--font-stamp)',
    WebkitMaskImage: DISTRESS_MASK_URI,
    maskImage: DISTRESS_MASK_URI,
    WebkitMaskSize: '360px 180px',
    maskSize: '360px 180px',
    WebkitMaskRepeat: 'repeat',
    maskRepeat: 'repeat',
  }

  return (
    <div
      className="flex items-center justify-center gap-0 select-none"
      style={{ fontSize: 'clamp(2.45rem, 11.2vw, 8.6rem)' }}
    >
      {/* Left Classical Greek Ionic Pillar */}
      <IonicPillarCutout variant={variant} />

      {/* Center stacked BOMBAY / GASLIGHT wordmark */}
      <div className="flex flex-col items-center justify-center leading-[0.84] tracking-[-0.015em] uppercase">
        {/* Row 1: BOMBAY */}
        <span className="block" style={maskStyle}>
          BOMBAY
        </span>

        {/* Row 2: GASLIGH + upright real gaslighter image locked seamlessly as "T" */}
        <div className="flex items-end justify-center -mt-[0.04em]">
          <span className="block" style={maskStyle}>
            GASLIGH
          </span>
          <img
            src="/images/gaslighter-t.png"
            alt=""
            aria-hidden="true"
            className="block w-auto shrink-0 select-none pointer-events-none"
            style={{
              height: '0.94em',
              marginLeft: '-0.03em',
              marginBottom: '0.01em',
              filter: 'drop-shadow(0 8px 16px rgba(10, 22, 12, 0.36))',
            }}
          />
        </div>
      </div>

      {/* Right Classical Greek Ionic Pillar (mirrored for regal symmetry) */}
      <IonicPillarCutout variant={variant} flipped />
    </div>
  )
}

/**
 * Heritage preloader inspired by Monument's rising chevron curtain & angled split reveal:
 * - Warm cream base (#EFE6D5) with stacked distressed "BOMBAY GASLIGHT" wordmark centerpiece
 *   (actual gaslighter photo forming the "T" in GASLIGHT)
 * - Rising textured green & cream chevron curtain sweeping bottom -> top as 0% -> 100% loads
 * - Wordmark vertically squashes/collapses out, then twin angled chevron panels split open
 *   to reveal the interactive hero page beneath.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const [percent, setPercent] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const curtainRef = useRef<HTMLDivElement>(null)
  const storefrontRef = useRef<HTMLDivElement>(null)
  const wordmarkDarkRef = useRef<HTMLDivElement>(null)
  const wordmarkLightRef = useRef<HTMLDivElement>(null)
  const labelsLightRef = useRef<HTMLDivElement>(null)
  const labelsDarkRef = useRef<HTMLDivElement>(null)
  const leftSplitRef = useRef<HTMLDivElement>(null)
  const rightSplitRef = useRef<HTMLDivElement>(null)
  const baseCreamRef = useRef<HTMLDivElement>(null)

  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    // Lock page scroll while preloader runs
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const counter = { value: 0 }

    const ctx = gsap.context(() => {
      // Initial states
      gsap.set(storefrontRef.current, { opacity: 0.22, scale: 0.94, scaleY: 1, y: 0 })
      // Curtain starts hidden just beneath the bottom edge with a subtle jagged chevron horizon
      gsap.set(curtainRef.current, {
        clipPath:
          'polygon(0% 106%, 18% 101%, 36% 105%, 54% 100%, 74% 104%, 100% 101%, 100% 100%, 0% 100%)',
      })
      gsap.set(labelsLightRef.current, { opacity: 0 })
      gsap.set(wordmarkLightRef.current, { opacity: 0 })
      gsap.set([leftSplitRef.current, rightSplitRef.current], { opacity: 0, xPercent: 0 })

      const tl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = prevOverflow
          onCompleteRef.current()
        },
      })

      /* -------------------------------------------------------------------- */
      /* [0.0s – 2.25s] Ghosted wordmark wakes up + green chevron curtain     */
      /*                sweeps up over cream backdrop as counter hits 100%    */
      /* -------------------------------------------------------------------- */
      tl.to(
        counter,
        {
          value: 100,
          duration: 2.15,
          ease: 'power2.inOut',
          onUpdate: () => setPercent(Math.round(counter.value)),
        },
        0.0
      )

      // Wordmark illuminates sharply from muted ghosted stamp to bold focal centerpiece
      tl.to(
        storefrontRef.current,
        {
          opacity: 1,
          scale: 1,
          duration: 0.95,
          ease: 'power3.out',
        },
        0.12
      )

      // Rising green & cream chevron curtain sweeping bottom -> top in two natural undulating steps
      tl.to(
        curtainRef.current,
        {
          clipPath:
            'polygon(0% 58%, 18% 50%, 36% 55%, 54% 48%, 74% 53%, 100% 49%, 100% 100%, 0% 100%)',
          duration: 1.15,
          ease: 'power2.inOut',
        },
        0.28
      )
      tl.to(
        curtainRef.current,
        {
          clipPath:
            'polygon(0% -6%, 18% -3%, 36% -6%, 54% -2%, 74% -5%, 100% -2%, 100% 100%, 0% 100%)',
          duration: 1.05,
          ease: 'power3.out',
        },
        1.25
      )

      // Flip Loading / % labels (and wordmark ink) smoothly from dark to warm cream as green curtain passes midline
      tl.to(labelsDarkRef.current, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 1.12)
      tl.to(labelsLightRef.current, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 1.14)
      tl.to(wordmarkDarkRef.current, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 1.12)
      tl.to(wordmarkLightRef.current, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 1.14)

      /* -------------------------------------------------------------------- */
      /* [2.35s – 2.95s] Wordmark squashes vertically to a crisp thin slit    */
      /*                 (signature Monument wordmark collapse!)              */
      /* -------------------------------------------------------------------- */
      tl.to(
        labelsLightRef.current,
        { opacity: 0, y: -6, duration: 0.28, ease: 'power2.in' },
        2.45
      )
      tl.to(
        storefrontRef.current,
        {
          scaleY: 0.035,
          scaleX: 1.06,
          skewX: -12,
          duration: 0.38,
          ease: 'power4.in',
        },
        2.48
      )
      tl.to(
        storefrontRef.current,
        {
          opacity: 0,
          scaleY: 0,
          duration: 0.14,
          ease: 'power2.in',
        },
        2.82
      )

      /* -------------------------------------------------------------------- */
      /* [2.92s – 3.75s] Swap to angled twin chevron panels & split open      */
      /*                 to reveal the live interactive hero page beneath!    */
      /* -------------------------------------------------------------------- */
      tl.set([leftSplitRef.current, rightSplitRef.current], { opacity: 1 }, 2.90)
      tl.set([curtainRef.current, baseCreamRef.current], { opacity: 0 }, 2.91)

      tl.to(
        leftSplitRef.current,
        {
          xPercent: -102,
          duration: 0.85,
          ease: 'power3.inOut',
        },
        2.96
      )
      tl.to(
        rightSplitRef.current,
        {
          xPercent: 102,
          duration: 0.85,
          ease: 'power3.inOut',
        },
        2.96
      )
      tl.to(
        rootRef.current,
        {
          opacity: 0,
          duration: 0.18,
          ease: 'none',
        },
        3.68
      )
    }, rootRef)

    return () => {
      document.body.style.overflow = prevOverflow
      ctx.revert()
    }
  }, [])

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading Bombay Gaslight Stores"
      className="fixed inset-0 z-[100] overflow-hidden select-none"
    >
      {/* 1. Initial warm Heritage Cream backdrop (replaces Monument burgundy) */}
      <div
        ref={baseCreamRef}
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 80% at 50% 50%, #f5efe2 0%, #ebe1ce 100%)',
        }}
      />

      {/* 2. Rising heritage green curtain with cream interactive wave lines (replaces chevrons) */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden will-change-[clip-path]"
        style={{
          backgroundColor: '#1f5e27',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(42,118,52,0.42) 0%, rgba(12,42,17,0.48) 100%)',
          }}
        />
        <InteractiveWaveLines
          alwaysVisible
          strokeColor="rgba(244, 237, 224, 0.34)"
          className="z-0"
        />
      </div>

      {/* 3. Left / Right angled split panels with matching cream interactive wave lines */}
      <div
        ref={leftSplitRef}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden will-change-transform"
        style={{
          clipPath: 'polygon(0% 0%, 56% 0%, 44% 50%, 56% 100%, 0% 100%)',
          backgroundColor: '#1f5e27',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(42,118,52,0.42) 0%, rgba(12,42,17,0.48) 100%)',
          }}
        />
        <InteractiveWaveLines
          alwaysVisible
          strokeColor="rgba(244, 237, 224, 0.34)"
          className="z-0"
        />
      </div>
      <div
        ref={rightSplitRef}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden will-change-transform"
        style={{
          clipPath: 'polygon(55.5% 0%, 100% 0%, 100% 100%, 55.5% 100%, 43.5% 50%)',
          backgroundColor: '#1f5e27',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(42,118,52,0.42) 0%, rgba(12,42,17,0.48) 100%)',
          }}
        />
        <InteractiveWaveLines
          alwaysVisible
          strokeColor="rgba(244, 237, 224, 0.34)"
          className="z-0"
        />
      </div>

      {/* 4. Dark green Loading / % micro-labels visible while cream backdrop shows */}
      <div
        ref={labelsDarkRef}
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex items-center justify-between px-4 sm:px-10 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#1f4d26]"
      >
        <span>Loading</span>
        <span className="tabular-nums">{percent}%</span>
      </div>

      {/* 5. Warm cream Loading / % micro-labels flipping in once green wave curtain passes */}
      <div
        ref={labelsLightRef}
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex items-center justify-between px-4 sm:px-10 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#f4ede0]"
      >
        <span>Loading</span>
        <span className="tabular-nums">{percent}%</span>
      </div>

      {/* 6. Stacked distressed "BOMBAY GASLIGHT" wordmark flanked by classical Greek Ionic pillars */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-3 sm:px-12">
        <div
          ref={storefrontRef}
          className="relative will-change-transform"
          role="img"
          aria-label="Bombay Gaslight"
        >
          {/* Cabernet burgundy (#741c32) visible over warm cream backdrop */}
          <div ref={wordmarkDarkRef}>
            <WordmarkLockup color="#741c32" variant="dark" />
          </div>

          {/* Warm Monument cream (#f4ede0) flipped in as green wave curtain passes midline */}
          <div ref={wordmarkLightRef} className="absolute inset-0">
            <WordmarkLockup color="#f4ede0" variant="light" />
          </div>
        </div>
      </div>
    </div>
  )
}
