import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Star } from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

interface CustomerReview {
  author: string
  quote: string
  rating: number
  detail: string
}

/**
 * Real public customer reviews for Bombay Gas Light Stores (Asilmetta, Visakhapatnam)
 * from web/Justdial listings (4.9★ overall for Reticulate - Bombay Gas Light Stores).
 */
const CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    author: 'M Ramya',
    rating: 5,
    detail: 'Visakhapatnam',
    quote:
      'We are very happy with the attention and service we received. After seeing your work we realise that gas pipeline is the most important for any house.',
  },
  {
    author: 'R Satyavathi',
    rating: 5,
    detail: 'Visakhapatnam',
    quote:
      'After getting LPG metered gas pipeline in my apartment I have saved a lot of space in my utility at my home kitchen.',
  },
  {
    author: 'S. Rama',
    rating: 5,
    detail: 'Madhurawada · Vizag',
    quote:
      'Excellent copper gas pipelining done in my Madhurwada site. Going to give them my Yendada site also for copper LPG gas pipeline.',
  },
  {
    author: 'CS',
    rating: 5,
    detail: 'Visakhapatnam',
    quote:
      'In Reticulate with Bombay Gas Light Stores, we get great work results because they have skilled workers and a responsive team.',
  },
  {
    author: 'SD Khadar',
    rating: 5,
    detail: 'Visakhapatnam',
    quote:
      'MS LPG gas pipeline for schools, colleges and commercial restaurants at affordable and budget friendly prices.',
  },
]

/**
 * Exact hex palette sampled directly from osmo-burn-scroll-transition-1440x900.mp4:
 * - Espresso dark: #3a1a14
 * - Deep crimson:  #9b1f1a
 * - Flame orange:  #f2460c
 * - Warm coral:    #ff7b53
 * - Golden amber:  #febf44
 * - Warm cream:    #ffe7c8
 */
const BURN_COLORS = {
  espresso: '#3a1a14',
  crimson: '#9b1f1a',
  orange: '#f2460c',
  coral: '#ff7b53',
  amber: '#febf44',
  cream: '#ffe7c8',
  aboutDark: '#0f1103',
  shopBlue: '#d2dfef',
}

/**
 * Smooth organic multi-harmonic wave contour resembling the layered
 * noise-driven flame edge in the Osmo burn scroll transition snippet.
 * Each band receives a unique phase & amplitude so band thicknesses swell
 * and taper organically across the viewport rather than looking parallel.
 */
function sampleWave(xNorm: number, progress: number, seed: number, ampPx: number): number {
  const t = progress * 5.2 + seed * 1.37
  return (
    Math.sin(xNorm * Math.PI * 2.15 + t * 0.9) * ampPx * 0.48 +
    Math.sin(xNorm * Math.PI * 4.85 - t * 1.18 + seed * 2.1) * ampPx * 0.28 +
    Math.sin(xNorm * Math.PI * 8.6 + t * 1.45 + seed * 0.85) * ampPx * 0.14 +
    Math.cos(xNorm * Math.PI * 13.4 - t * 0.8 + seed * 3.0) * ampPx * 0.08
  )
}

function drawOrganicBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  yCenter: number,
  ampPx: number,
  progress: number,
  seed: number,
  fillStyle: string,
  fillBelow: boolean
) {
  const steps = Math.max(88, Math.ceil(width / 16))
  ctx.beginPath()
  if (fillBelow) {
    ctx.moveTo(-2, height + 2)
  } else {
    ctx.moveTo(-2, -2)
  }
  for (let i = 0; i <= steps; i++) {
    const xNorm = i / steps
    const x = xNorm * (width + 4) - 2
    const y = yCenter + sampleWave(xNorm, progress, seed, ampPx)
    ctx.lineTo(x, y)
  }
  if (fillBelow) {
    ctx.lineTo(width + 2, height + 2)
  } else {
    ctx.lineTo(width + 2, -2)
  }
  ctx.closePath()
  ctx.fillStyle = fillStyle
  ctx.fill()
}

export function BurnTransition() {
  const trackRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const phase1CopyRef = useRef<HTMLDivElement>(null)
  const phase2CopyRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)

  useEffect(() => {
    const track = trackRef.current
    const canvas = canvasRef.current
    if (!track || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight

    const renderFrame = (p: number) => {
      progressRef.current = p
      ctx.clearRect(0, 0, width, height)

      // Responsive flame wave amplitude & crisp band thickness matching the 1440x900 video
      const amp = Math.max(24, Math.min(54, height * 0.052))
      const bandThickness = Math.max(18, Math.min(34, height * 0.032))

      // Smooth eased segments across scroll progress [0..1]
      // Wave 1 [0.02 → 0.44]: Reveal cream (#ffe7c8) upward from dark espresso (#3a1a14)
      //   Top: #3a1a14  |  4 bands: #9b1f1a → #f2460c → #ff7b53 → #febf44  |  Bottom: #ffe7c8
      // Wave 2 [0.56 → 0.98]: Cover cream (#ffe7c8) upward into deep About dark (#0f1103 via #3a1a14)
      //   Top: #ffe7c8  |  4 bands: #9b1f1a → #f2460c → #ff7b53 → #febf44  |  Bottom: #3a1a14 → #0f1103
      const margin = amp * 1.9 + bandThickness * 4.6

      if (p < 0.02) {
        // Gentle entry: transition cleanly from ShopGrid (#d2dfef) into espresso (#3a1a14) burn start
        ctx.fillStyle = BURN_COLORS.espresso
        ctx.fillRect(0, 0, width, height)
      } else if (p < 0.5) {
        const u = Math.min(1, Math.max(0, (p - 0.02) / 0.44))
        // Start slightly below bottom, end completely past top
        const baseY = height + margin - u * (height + margin * 2)

        // Base background: espresso dark (#3a1a14) above the flame lip
        ctx.fillStyle = BURN_COLORS.espresso
        ctx.fillRect(0, 0, width, height)

        // Draw 4 crisp flame bands + revealed cream (#ffe7c8) from back to front (fillBelow)
        const layers: Array<{ offset: number; seed: number; color: string }> = [
          { offset: -bandThickness * 0.95, seed: 1.1, color: BURN_COLORS.crimson },
          { offset: 0.0, seed: 2.3, color: BURN_COLORS.orange },
          { offset: bandThickness * 0.95, seed: 3.7, color: BURN_COLORS.coral },
          { offset: bandThickness * 1.85, seed: 4.9, color: BURN_COLORS.amber },
          { offset: bandThickness * 2.75, seed: 6.1, color: BURN_COLORS.cream },
        ]
        for (const layer of layers) {
          // Vary thickness slightly per wave so bands feel alive
          const drift = Math.sin(u * Math.PI * 2 + layer.seed) * 5
          drawOrganicBand(
            ctx,
            width,
            height,
            baseY + layer.offset + drift,
            amp * (0.9 + (layer.seed % 3) * 0.08),
            p,
            layer.seed,
            layer.color,
            true
          )
        }
      } else {
        const u = Math.min(1, Math.max(0, (p - 0.52) / 0.44))
        // Reverse cover sweep matching frame_11..frame_15 of the Osmo video!
        // Cream (#ffe7c8) on top, dark #3a1a14 rising upward from bottom with exact 4 bands
        const baseY = height + margin - u * (height + margin * 2)

        ctx.fillStyle = BURN_COLORS.cream
        ctx.fillRect(0, 0, width, height)

        // Blend bottom fill smoothly from exact snippet espresso #3a1a14 → About #0f1103 at very end
        const darkMix = Math.min(1, Math.max(0, (u - 0.72) / 0.28))
        const bottomColor = darkMix > 0 ? mixHex(BURN_COLORS.espresso, BURN_COLORS.aboutDark, darkMix) : BURN_COLORS.espresso

        const layers: Array<{ offset: number; seed: number; color: string }> = [
          { offset: -bandThickness * 0.95, seed: 7.2, color: BURN_COLORS.crimson },
          { offset: 0.0, seed: 8.4, color: BURN_COLORS.orange },
          { offset: bandThickness * 0.95, seed: 9.8, color: BURN_COLORS.coral },
          { offset: bandThickness * 1.85, seed: 11.1, color: BURN_COLORS.amber },
          { offset: bandThickness * 2.75, seed: 12.5, color: bottomColor },
        ]
        for (const layer of layers) {
          const drift = Math.sin(u * Math.PI * 2 + layer.seed) * 5
          drawOrganicBand(
            ctx,
            width,
            height,
            baseY + layer.offset + drift,
            amp * (0.9 + (layer.seed % 3) * 0.08),
            p,
            layer.seed,
            layer.color,
            true
          )
        }
      }

      // Update copy opacity synced seamlessly to the two Osmo burn beats
      if (phase1CopyRef.current) {
        const o1 = 1 - Math.min(1, Math.max(0, (p - 0.14) / 0.24))
        phase1CopyRef.current.style.opacity = String(o1)
        phase1CopyRef.current.style.pointerEvents = o1 > 0.2 ? 'auto' : 'none'
        phase1CopyRef.current.style.transform = `translate3d(0, ${-uClamp(p / 0.42) * 32}px, 0)`
      }
      if (phase2CopyRef.current) {
        const fadeIn = uClamp((p - 0.28) / 0.16)
        const fadeOut = 1 - uClamp((p - 0.66) / 0.2)
        const o2 = fadeIn * fadeOut
        phase2CopyRef.current.style.opacity = String(o2)
        phase2CopyRef.current.style.transform = `translate3d(0, ${(1 - fadeIn) * 24 - uClamp((p - 0.56) / 0.3) * 22}px, 0)`
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderFrame(progressRef.current)
    }

    resize()
    window.addEventListener('resize', resize)

    const ctxGsap = gsap.context(() => {
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.45,
        onUpdate: (self) => {
          renderFrame(self.progress)
        },
      })
    }, track)

    return () => {
      window.removeEventListener('resize', resize)
      ctxGsap.revert()
    }
  }, [])

  return (
    <section
      ref={trackRef}
      aria-label="Scroll transition to About Bombay Gaslight"
      className="relative w-full h-[185vh] bg-[#3a1a14] md:h-[215vh]"
      style={{ marginTop: '-1px' }}
    >
      {/* Subtle organic curved entry divider from ShopGrid powder-blue (#d2dfef) into #3a1a14 */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-20 w-full overflow-hidden leading-none bg-[#d2dfef]"
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="block h-[54px] sm:h-[78px] w-full"
        >
          <path
            d="M0,48 C180,98 340,12 520,56 C700,98 890,18 1080,62 C1240,98 1360,44 1440,54 L1440,120 L0,120 Z"
            fill="#9b1f1a"
          />
          <path
            d="M0,62 C190,108 360,26 540,70 C720,112 910,32 1100,76 C1250,110 1370,58 1440,68 L1440,120 L0,120 Z"
            fill="#f2460c"
          />
          <path
            d="M0,76 C200,116 380,40 560,84 C740,124 930,46 1120,88 C1260,118 1380,72 1440,82 L1440,120 L0,120 Z"
            fill="#ff7b53"
          />
          <path
            d="M0,90 C210,124 400,56 580,96 C760,132 950,62 1140,100 C1270,124 1390,86 1440,94 L1440,120 L0,120 Z"
            fill="#febf44"
          />
          <path
            d="M0,102 C220,132 420,70 600,108 C780,140 970,76 1160,112 C1280,130 1400,98 1440,106 L1440,120 L0,120 Z"
            fill="#3a1a14"
          />
        </svg>
      </div>

      {/* Pinned full-viewport canvas burn wipe */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 block h-full w-full"
        />

        {/* Beat 1: Scrolling customer reviews on exact #3a1a14 background */}
        <div
          ref={phase1CopyRef}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center px-0 text-center"
        >
          <p className="mb-2 px-5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#febf44] sm:mb-3 sm:px-6 sm:text-[11px] sm:tracking-[0.28em]">
            Est. 1945 · Visakhapatnam · 4.9 / 5 Rated
          </p>
          <h3 className="mb-6 px-5 font-editorial text-[clamp(1.5rem,3vw,2.35rem)] font-bold leading-tight tracking-[-0.02em] text-[#f5ecea]/95 sm:mb-8 sm:px-6">
            What Vizag says about us
          </h3>

          {/* Seamless infinite horizontal scrolling review cards (pauses on hover) */}
          <div
            className="reviews-marquee-wrap relative w-full overflow-hidden py-2"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            }}
          >
            <div className="reviews-marquee-track">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  aria-hidden={dup === 1 ? 'true' : undefined}
                  className="flex shrink-0 items-stretch gap-4 pr-4 sm:gap-5 sm:pr-5"
                >
                  {CUSTOMER_REVIEWS.map((review, idx) => (
                    <article
                      key={`${dup}-${idx}`}
                      className="flex w-[268px] shrink-0 flex-col justify-between rounded-2xl border border-[#febf44]/20 bg-[#f5ecea]/[0.06] p-4 text-left backdrop-blur-[2px] transition-colors duration-200 hover:border-[#febf44]/45 hover:bg-[#f5ecea]/[0.1] sm:w-[370px] sm:p-6"
                    >
                      <div>
                        <div
                          className="mb-3.5 flex items-center gap-1"
                          aria-label={`${review.rating} out of 5 stars`}
                        >
                          {Array.from({ length: review.rating }).map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="h-3.5 w-3.5 fill-[#febf44] text-[#febf44]"
                            />
                          ))}
                        </div>
                        <p className="text-[14.5px] leading-[1.6] text-[#f5ecea]/92 sm:text-[15.5px]">
                          &ldquo;{review.quote}&rdquo;
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#f5ecea]/12 pt-3.5">
                        <span className="text-[13px] font-semibold tracking-[0.01em] text-[#febf44]">
                          {review.author}
                        </span>
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#f5ecea]/60">
                          {review.detail}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Beat 2 typography revealed on exact #ffe7c8 cream */}
        <div
          ref={phase2CopyRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
        >
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9b1f1a]">
            Our Story
          </p>
          <h2 className="font-editorial text-[clamp(2.4rem,6vw,5.2rem)] font-bold leading-[0.96] tracking-[-0.03em] text-[#3a1a14]">
            The quiet heartbeat
            <br />
            of Vizag&apos;s kitchens
          </h2>
        </div>
      </div>
    </section>
  )
}

function uClamp(v: number): number {
  return Math.min(1, Math.max(0, v))
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16)
  const b = parseInt(hexB.slice(1), 16)
  const r1 = (a >> 16) & 255
  const g1 = (a >> 8) & 255
  const b1 = a & 255
  const r2 = (b >> 16) & 255
  const g2 = (b >> 8) & 255
  const b2 = b & 255
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const bl = Math.round(b1 + (b2 - b1) * t)
  return `rgb(${r}, ${g}, ${bl})`
}
