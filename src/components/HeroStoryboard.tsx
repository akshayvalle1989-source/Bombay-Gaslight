import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown } from 'lucide-react'
import { InteractiveWaveLines, type WavePoint } from './InteractiveWaveLines'
import { VideoWatermarkHeal } from './VideoWatermarkHeal'

gsap.registerPlugin(ScrollTrigger)

export interface HeroStoryboardHandle {
  replay: () => void
  jumpToRecipes: () => void
  jumpToStage: (stageIndex: number) => void
}

interface HeroStoryboardProps {
  preloaderDone: boolean
  onShopClick: () => void
  onAddRecipeBundle: (bundleIds: string[], title: string) => void
}

const FRAME2_HEADLINE_WORDS = [
  { text: 'Gaslight', line: 0 },
  { text: 'your', line: 0 },
  { text: 'indecisions', line: 1 },
  { text: 'away!', line: 1 },
]

const FRAME1_BLOCKOUT_WORDS = [
  { text: 'Before', italic: false, line: 0 },
  { text: 'everything,', italic: false, line: 0 },
  { text: 'the', italic: true, line: 1 },
  { text: 'flame.', italic: true, line: 1 },
]

const SHUTTER_SLAT_COUNT = 10

/**
 * Tight normalized (0..1) cutout polygon matching the polka-dot stove box & lit flame
 * inside mobile-hero-stove-4k.jpg (9:16 locked box). Zero wave lines draw inside it.
 */
const FRAME1_STOVE_CUTOUT_MOBILE: readonly WavePoint[] = [
  [0.055, 0.555],
  [0.055, 0.640],
  [0.140, 0.688],
  [0.320, 0.758],
  [0.620, 0.715],
  [0.945, 0.630],
  [0.955, 0.545],
  [0.800, 0.488],
  [0.505, 0.470],
  [0.395, 0.450],
  [0.380, 0.405],
  [0.300, 0.405],
  [0.275, 0.475],
  [0.170, 0.495],
]

/**
 * Tight normalized (0..1) cutout polygon matching the polka-dot stove box & lit flame
 * inside desktop-hero-stove.jpg (16:9 locked box). Zero wave lines draw inside it.
 */
const FRAME1_STOVE_CUTOUT_DESKTOP: readonly WavePoint[] = [
  [0.458, 0.375],
  [0.458, 0.545],
  [0.505, 0.610],
  [0.640, 0.875],
  [0.705, 0.875],
  [1.000, 0.720],
  [1.000, 0.215],
  [0.748, 0.295],
  [0.728, 0.145],
  [0.635, 0.145],
  [0.615, 0.335],
]

const MOBILE_WAVE_CUTOUTS = [FRAME1_STOVE_CUTOUT_MOBILE] as const
const DESKTOP_WAVE_CUTOUTS = [FRAME1_STOVE_CUTOUT_DESKTOP] as const

const STAGE_META = [
  { id: 'stove', label: 'The flame', accent: '#EFEE32', progress: 0.0 },
  { id: 'spread', label: 'The kitchen', accent: '#dc5042', progress: 0.50 },
  { id: 'bronze', label: 'Crafted', accent: '#f4cf5d', progress: 0.94 },
]

export const HeroStoryboard = forwardRef<HeroStoryboardHandle, HeroStoryboardProps>(
  function HeroStoryboard({ preloaderDone, onShopClick, onAddRecipeBundle }, ref) {
    // Keep external prop contract intact while Frame 2/3 run cleanly without inline CTAs
    void onShopClick
    void onAddRecipeBundle

    const [activeStage, setActiveStage] = useState(0)
    const [legacyYears, setLegacyYears] = useState(0)

    const trackRef = useRef<HTMLElement>(null)
    const parallaxRef = useRef<HTMLDivElement>(null)
    const scrollProgressRef = useRef<HTMLDivElement>(null)

    // Unified Frame 1 layers & shared typography refs (desktop + mobile)
    const frame1WrapRef = useRef<HTMLDivElement>(null)
    const frame1CopyRef = useRef<HTMLDivElement>(null)
    const frame1HintRef = useRef<HTMLDivElement>(null)
    const quantifierRef = useRef<HTMLDivElement>(null)
    const frame1HeadlineRef = useRef<HTMLDivElement>(null)
    const blockWordTextRefs = useRef<(HTMLSpanElement | null)[]>([])
    const blockWordCurtainRefs = useRef<(HTMLSpanElement | null)[]>([])

    // Unified Frame 2 (Amalfi open-window stove-pivot kitchen)
    const f2WrapRef = useRef<HTMLDivElement>(null)
    const mobileF2FullRef = useRef<HTMLImageElement>(null)
    const deskF2FullRef = useRef<HTMLImageElement>(null)
    const mobileF2FloatingStoveRef = useRef<HTMLDivElement>(null)
    const deskF2FloatingStoveRef = useRef<HTMLDivElement>(null)
    const mobileF2StoveShadowRef = useRef<HTMLDivElement>(null)
    const deskF2StoveShadowRef = useRef<HTMLDivElement>(null)
    const mobileF2FlameRef = useRef<HTMLDivElement>(null)
    const deskF2FlameRef = useRef<HTMLDivElement>(null)
    const mobileF2SteamRef = useRef<HTMLDivElement>(null)
    const deskF2SteamRef = useRef<HTMLDivElement>(null)
    const f2HeadlineRef = useRef<HTMLDivElement>(null)
    const f2HeadlineWordRefs = useRef<(HTMLSpanElement | null)[]>([])
    const f2CursorRef = useRef<HTMLSpanElement>(null)

    // Osmo Shutter Page Transition + Frame 3 (Bronze, Steel, Ceramic)
    const shutterWrapRef = useRef<HTMLDivElement>(null)
    const shutterSlatRefs = useRef<(HTMLDivElement | null)[]>([])
    const f3WrapRef = useRef<HTMLDivElement>(null)
    const mobileF3VideoRef = useRef<HTMLVideoElement>(null)
    const deskF3VideoRef = useRef<HTMLVideoElement>(null)
    const f3CopyRef = useRef<HTMLDivElement>(null)

    // Post-preloader Frame 1 intro on BOTH desktop & mobile:
    // 1) Compact transparent glass numeric quantifier counts 0+ -> 75+
    // 2) "Before everything, the flame." plays the Osmo block-out text reveal animation
    useEffect(() => {
      if (!preloaderDone) return

      const counter = { val: 0 }
      const qEl = quantifierRef.current
      const hEl = frame1HeadlineRef.current
      const texts = blockWordTextRefs.current
      const curtains = blockWordCurtainRefs.current

      const tl = gsap.timeline()

      if (qEl) {
        tl.fromTo(
          qEl,
          { opacity: 0, y: 18, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out' },
          0
        )
      }

      tl.to(
        counter,
        {
          val: 75,
          duration: 1.25,
          ease: 'power3.out',
          onUpdate: () => setLegacyYears(Math.round(counter.val)),
        },
        0.05
      )

      if (hEl) {
        tl.set(hEl, { opacity: 1 }, 0)
      }

      FRAME1_BLOCKOUT_WORDS.forEach((_, idx) => {
        const textEl = texts[idx]
        const curtainEl = curtains[idx]
        if (!textEl || !curtainEl) return
        const start = 0.24 + idx * 0.16

        tl.set(textEl, { opacity: 0 }, 0)
        tl.set(
          curtainEl,
          { scaleY: 0, scaleX: 1, transformOrigin: 'bottom center' },
          0
        )

        tl.to(
          curtainEl,
          { scaleY: 1, duration: 0.24, ease: 'power3.out' },
          start
        )
        tl.set(textEl, { opacity: 1 }, start + 0.24)
        tl.to(
          curtainEl,
          {
            scaleX: 0,
            transformOrigin: 'right center',
            duration: 0.3,
            ease: 'power3.inOut',
          },
          start + 0.24
        )
      })

      return () => {
        tl.kill()
      }
    }, [preloaderDone])

    // Subtle real-time 2.5D mouse parallax across desktop viewport (fine pointer only)
    useEffect(() => {
      const el = parallaxRef.current
      if (!el) return
      if (window.matchMedia('(pointer: coarse)').matches) return

      const qx = gsap.quickTo(el, 'x', { duration: 0.85, ease: 'power3.out' })
      const qy = gsap.quickTo(el, 'y', { duration: 0.85, ease: 'power3.out' })

      const handleMove = (e: PointerEvent) => {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
        const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
        qx(-nx * 10)
        qy(-ny * 6)
      }
      const handleLeave = () => {
        qx(0)
        qy(0)
      }

      window.addEventListener('pointermove', handleMove, { passive: true })
      window.addEventListener('pointerleave', handleLeave)
      return () => {
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerleave', handleLeave)
      }
    }, [])

    // Master unified scroll-driven GSAP ScrollTrigger choreography (desktop + mobile)
    useEffect(() => {
      const track = trackRef.current
      if (!track) return

      const ctx = gsap.context(() => {
        const f2FullEls = [mobileF2FullRef.current, deskF2FullRef.current].filter(Boolean)
        const f2StoveEls = [
          mobileF2FloatingStoveRef.current,
          deskF2FloatingStoveRef.current,
        ].filter(Boolean)
        const f2ShadowEls = [
          mobileF2StoveShadowRef.current,
          deskF2StoveShadowRef.current,
        ].filter(Boolean)
        const f2FlameEls = [mobileF2FlameRef.current, deskF2FlameRef.current].filter(Boolean)
        const f2SteamEls = [mobileF2SteamRef.current, deskF2SteamRef.current].filter(Boolean)
        const f2HeadlineWords = f2HeadlineWordRefs.current.filter(
          Boolean
        ) as HTMLSpanElement[]

        /* ---------------------- Initial Start State ---------------------- */
        gsap.set(frame1WrapRef.current, { opacity: 1, scale: 1 })
        gsap.set(frame1CopyRef.current, { opacity: 1, y: 0 })
        gsap.set(frame1HintRef.current, { opacity: 1, y: 0 })

        gsap.set(f2WrapRef.current, {
          opacity: 0,
          scale: 1.0,
          yPercent: 0,
          borderRadius: 0,
        })
        gsap.set(f2FullEls, { opacity: 0, scale: 1.0, y: 0 })
        gsap.set(f2StoveEls, { y: '-82vh', scale: 0.64, opacity: 0 })
        gsap.set(f2ShadowEls, { opacity: 0, scale: 0.45 })
        gsap.set(f2FlameEls, { opacity: 0 })
        gsap.set(f2SteamEls, { opacity: 0 })
        gsap.set(f2HeadlineRef.current, { opacity: 0 })
        gsap.set(f2CursorRef.current, { opacity: 0 })
        if (f2HeadlineWords.length > 0) {
          gsap.set(f2HeadlineWords, { opacity: 0, y: 10, filter: 'blur(4px)' })
        }

        const shutterSlats = shutterSlatRefs.current.filter(Boolean) as HTMLDivElement[]
        gsap.set(shutterWrapRef.current, { opacity: 0 })
        if (shutterSlats.length > 0) {
          gsap.set(shutterSlats, { scaleY: 0, transformOrigin: 'bottom center' })
        }
        gsap.set(f3WrapRef.current, {
          opacity: 0,
          scale: 1,
          yPercent: 0,
          borderRadius: 0,
        })
        gsap.set(f3CopyRef.current, { opacity: 0, y: 18 })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: track,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.68,
            onUpdate: (self) => {
              const p = self.progress
              if (scrollProgressRef.current) {
                scrollProgressRef.current.style.transform = `scaleX(${p})`
              }
              if (p < 0.20) setActiveStage(0)
              else if (p < 0.68) setActiveStage(1)
              else setActiveStage(2)
            },
          },
        })

        /* ================================================================== */
        /* [0 -> 14] FRAME 1 -> OPEN-WINDOW EMPTY AMALFI FRAME 2              */
        /* ================================================================== */
        tl.to(frame1HintRef.current, { opacity: 0, y: -12, duration: 5, ease: 'power1.in' }, 1)
        tl.to(frame1CopyRef.current, { opacity: 0, y: -20, duration: 6, ease: 'power2.in' }, 3)
        tl.to(frame1WrapRef.current, { opacity: 0, duration: 8, ease: 'power2.inOut' }, 5)
        tl.to(f2WrapRef.current, { opacity: 1, duration: 8, ease: 'power2.inOut' }, 6)

        /* ================================================================== */
        /* [8 -> 35] POLKA-DOT STOVE DROP-IN (top -> mid-frame -> lands)      */
        /* ================================================================== */
        tl.to(f2StoveEls, { opacity: 1, duration: 3, ease: 'power1.out' }, 8)
        tl.to(f2StoveEls, { y: '-44vh', scale: 0.72, duration: 9, ease: 'power2.out' }, 8)
        tl.to(f2ShadowEls, { opacity: 0.18, scale: 0.58, duration: 9, ease: 'power1.out' }, 8)

        tl.to(f2StoveEls, { y: '-22vh', scale: 0.88, duration: 9, ease: 'power2.inOut' }, 17)
        tl.to(f2ShadowEls, { opacity: 0.42, scale: 0.82, duration: 9, ease: 'power1.inOut' }, 17)

        tl.to(f2StoveEls, { y: 0, scale: 1.0, duration: 9, ease: 'power3.out' }, 26)
        tl.to(f2ShadowEls, { opacity: 0.72, scale: 1.0, duration: 9, ease: 'power2.out' }, 26)

        /* ================================================================== */
        /* [35 -> 47] CLEAN UTENSILS REVEAL FROM EMPTY COUNTER (zero blur!)   */
        /* ================================================================== */
        tl.to(f2FullEls, { opacity: 1, duration: 10, ease: 'power2.out' }, 35)
        tl.to(f2StoveEls, { opacity: 0, duration: 5, ease: 'none' }, 40)
        tl.to(f2ShadowEls, { opacity: 0, duration: 5, ease: 'none' }, 40)
        tl.to(f2FlameEls, { opacity: 1, duration: 6, ease: 'power2.out' }, 41)
        tl.to(f2SteamEls, { opacity: 1, duration: 8, ease: 'power2.out' }, 42)

        /* ================================================================== */
        /* [47 -> 57] GREAT VIBES YELLOW + ORANGE CONTOUR TYPEWRITER HEADLINE */
        /* ================================================================== */
        tl.set(f2HeadlineRef.current, { opacity: 1 }, 47)
        tl.to(f2CursorRef.current, { opacity: 1, duration: 1.5 }, 47)
        if (f2HeadlineWords.length > 0) {
          tl.to(
            f2HeadlineWords,
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 4.5,
              stagger: 2.3,
              ease: 'power2.out',
            },
            47.5
          )
        }
        tl.to(f2CursorRef.current, { opacity: 0, duration: 2.5 }, 57)

        /* ================================================================== */
        /* [59 -> 83] OSMO 10-SLAT SHUTTER PAGE TRANSITION -> FRAME 3         */
        /* Exact match to osmo-shutter-page-transition-1440x900.mp4           */
        /* ================================================================== */
        tl.set(shutterWrapRef.current, { opacity: 1 }, 59)
        if (shutterSlats.length > 0) {
          tl.set(shutterSlats, { transformOrigin: 'bottom center' }, 59)
          tl.to(
            shutterSlats,
            {
              scaleY: 1,
              duration: 5.5,
              stagger: { each: 0.45, from: 'end' },
              ease: 'power2.inOut',
            },
            59
          )
        }

        // Swap Frame 2 -> full-bleed Frame 3 cleanly behind closed shutter
        tl.set(f2WrapRef.current, { opacity: 0 }, 69)
        tl.set(f3WrapRef.current, { opacity: 1, scale: 1, borderRadius: 0 }, 69)

        // Sweep slats open top -> bottom revealing Frame 3 bronze studio
        if (shutterSlats.length > 0) {
          tl.set(shutterSlats, { transformOrigin: 'top center' }, 70)
          tl.to(
            shutterSlats,
            {
              scaleY: 0,
              duration: 6,
              stagger: { each: 0.45, from: 'start' },
              ease: 'power3.inOut',
            },
            70
          )
        }
        tl.set(shutterWrapRef.current, { opacity: 0 }, 81.5)
        tl.to(f3CopyRef.current, { opacity: 1, y: 0, duration: 9, ease: 'power3.out' }, 75)

        // Calm hold before scrolling naturally into the 6-item ShopGrid
        tl.to({}, { duration: 12 }, 88)
      }, track)

      return () => ctx.revert()
    }, [])

    const scrollToProgress = (progress: number) => {
      const track = trackRef.current
      if (!track) return
      const scrollable = Math.max(0, track.offsetHeight - window.innerHeight)
      window.scrollTo({ top: track.offsetTop + scrollable * progress, behavior: 'smooth' })
    }

    useImperativeHandle(ref, () => ({
      replay: () => scrollToProgress(0),
      jumpToRecipes: () => scrollToProgress(0.50),
      jumpToStage: (stageIndex: number) => {
        const meta = STAGE_META[Math.max(0, Math.min(STAGE_META.length - 1, stageIndex))]
        scrollToProgress(meta.progress)
      },
    }))

    return (
      <section
        ref={trackRef}
        id="home"
        aria-label="Bombay Gaslight interactive scroll storyboard"
        className="relative h-[440vh] w-full bg-[#d2dfef]"
      >
        {/* Pinned sticky full-viewport stage (sits cleanly beneath the fixed top navbar) */}
        <div className="studio-backdrop sticky top-[42px] h-[calc(100svh-42px)] min-h-[520px] w-full overflow-hidden md:top-[48px] md:h-[calc(100svh-48px)] md:min-h-[580px]">
          {/* Interactive diagonal wave lines across backdrop on BOTH mobile & desktop */}
          <InteractiveWaveLines alwaysVisible />

          {/* Subtle mouse-move 2.5D parallax wrapper */}
          <div ref={parallaxRef} className="absolute inset-0 will-change-transform md:inset-[-14px]">
            {/* ============================================================== */}
            {/* FRAME 1: Polka-dot stove + blue flame + wave cutout            */}
            {/* ============================================================== */}
            <div ref={frame1WrapRef} className="absolute inset-0 will-change-transform">
              {/* Mobile (9:16 portrait master with marigold gaslighter) */}
              <div className="md:hidden absolute inset-0 overflow-hidden">
                <div className="absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                  <img
                    src="/images/mobile-hero-stove-4k.jpg"
                    alt="Black and yellow polka-dot three-burner gas stove with live electric-blue flame and marigold gaslighter"
                    className="h-full w-full object-cover object-center"
                  />
                  <InteractiveWaveLines
                    alwaysVisible
                    strokeColor="rgba(255, 250, 240, 0.28)"
                    className="z-10"
                    cutoutPolygons={MOBILE_WAVE_CUTOUTS}
                  />
                  <div
                    aria-hidden="true"
                    className="flame-glow-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                    style={{
                      left: '34.5%',
                      top: '54%',
                      width: '30%',
                      height: '18%',
                      background:
                        'radial-gradient(ellipse at center, rgba(56,189,248,0.45) 0%, rgba(14,165,233,0.12) 55%, rgba(56,189,248,0) 80%)',
                    }}
                  />
                </div>
              </div>

              {/* Desktop (16:9 widescreen polka-dot stove master — spotless sky & zero watermark!) */}
              <div className="hidden md:block absolute inset-0 overflow-hidden">
                <div className="absolute left-1/2 top-1/2 aspect-[16/9] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                  <img
                    src="/images/desktop-hero-stove.jpg"
                    alt="Black and yellow polka-dot three-burner gas stove with live electric-blue flame"
                    className="h-full w-full object-cover object-center"
                  />
                  <InteractiveWaveLines
                    alwaysVisible
                    strokeColor="rgba(255, 250, 240, 0.24)"
                    className="z-10"
                    cutoutPolygons={DESKTOP_WAVE_CUTOUTS}
                  />
                  <div
                    aria-hidden="true"
                    className="flame-glow-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                    style={{
                      left: '68.8%',
                      top: '41.5%',
                      width: '16%',
                      height: '22%',
                      background:
                        'radial-gradient(ellipse at center, rgba(56,189,248,0.48) 0%, rgba(14,165,233,0.14) 55%, rgba(56,189,248,0) 82%)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* FRAME 3: BRONZE, STEEL, CERAMIC (BOTH MOBILE & DESKTOP)        */}
            {/* ============================================================== */}
            <div
              ref={f3WrapRef}
              className="absolute inset-0 z-[13] overflow-hidden will-change-transform"
              style={{
                opacity: 0,
                background:
                  'radial-gradient(ellipse 85% 58% at 50% 6%, rgba(235, 190, 92, 0.24) 0%, rgba(16, 66, 40, 0.96) 52%, #082315 100%)',
              }}
            >
              {/* Soft overhead golden spotlight cone */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[58%] z-[1]"
                style={{
                  background:
                    'conic-gradient(from 180deg at 50% -10%, transparent 152deg, rgba(244, 204, 112, 0.18) 174deg, rgba(255, 224, 148, 0.28) 180deg, rgba(244, 204, 112, 0.18) 186deg, transparent 208deg)',
                  filter: 'blur(10px)',
                }}
              />

              {/* Mobile Frame 3 video (9:16 portrait orbiting cookware + sparkle heal) */}
              <div className="md:hidden pointer-events-none absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                <video
                  ref={mobileF3VideoRef}
                  src="/images/mobile-f3-bronze-1080p.mp4"
                  poster="/images/mobile-f3-bronze-4k.jpg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  aria-label="Camera orbiting gleaming hammered bronze and copper cookware set on wet dark slate with rippling water reflections and rising steam"
                  className="h-full w-full object-cover object-center"
                />
                <VideoWatermarkHeal videoRef={mobileF3VideoRef} />
              </div>

              {/* Desktop Frame 3: native 16:9 widescreen orbiting bronze cookware + real water ripples */}
              <div className="hidden md:block pointer-events-none absolute inset-0 overflow-hidden bg-[#0a3623]">
                {/* Balanced SVG micro-sharpen filter (kernel sum = 1.0) brings out hammered bronze detail */}
                <svg aria-hidden="true" className="absolute h-0 w-0">
                  <defs>
                    <filter id="f3-desktop-sharpen" colorInterpolationFilters="sRGB">
                      <feConvolveMatrix
                        order="3"
                        kernelMatrix="0 -0.45 0 -0.45 2.8 -0.45 0 -0.45 0"
                        preserveAlpha="true"
                      />
                    </filter>
                  </defs>
                </svg>
                <div className="absolute left-1/2 top-1/2 aspect-[16/9] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                  <video
                    ref={deskF3VideoRef}
                    src="/images/desktop-f3-bronze-16x9.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    aria-label="Camera orbiting gleaming hammered bronze and copper cookware set on wet dark slate with live rippling emerald water reflections and rising steam"
                    className="h-full w-full object-cover object-bottom"
                    style={{
                      filter:
                        'url(#f3-desktop-sharpen) contrast(1.18) saturate(1.24) brightness(1.04)',
                    }}
                  />
                  {/* Live feathered patch heals bottom-right Gemini sparkle cleanly in 16:9 coordinates */}
                  <VideoWatermarkHeal
                    videoRef={deskF3VideoRef}
                    patchLeft="91.6%"
                    patchTop="84.8%"
                    patchWidth="5.8%"
                    patchHeight="9.6%"
                    srcXRatio={0.80}
                    srcYRatio={0.80}
                    srcWRatio={0.058}
                    srcHRatio={0.096}
                  />
                </div>

                {/* Soft top emerald scrim keeps "CRAFTED TO LAST" crisp over the bright overhead spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[36%]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(6, 30, 19, 0.56) 0%, rgba(6, 30, 19, 0.18) 55%, rgba(6, 30, 19, 0) 100%)',
                  }}
                />
              </div>

              {/* Shared Frame 3 headline centered cleanly above the cookware */}
              <div
                ref={f3CopyRef}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute top-[19%] left-1/2 z-10 w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 px-5 text-center will-change-transform md:top-[25%] md:max-w-[780px]"
              >
                <p
                  className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#f4d07a] md:mb-3 md:inline-block md:rounded-full md:border md:border-[#f4d07a]/55 md:bg-[#062216]/78 md:px-4 md:py-1.5 md:text-[12px] md:backdrop-blur-md md:shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
                >
                  Crafted To Last
                </p>
                <h2
                  className="font-editorial text-[clamp(2rem,7.2vw,2.65rem)] leading-[1.06] font-bold tracking-[-0.025em] text-[#fffaf0] md:text-[clamp(2.9rem,4.8vw,4.5rem)]"
                  style={{ textShadow: '0 4px 20px rgba(4, 34, 18, 0.55)' }}
                >
                  Bronze, Steel, Ceramic
                  <span className="mt-1 block italic font-semibold text-[#f7d889]">
                    all under one hood.
                  </span>
                </h2>
              </div>
            </div>

            {/* Osmo 10-slat horizontal shutter page transition (Frame 2 -> Frame 3) */}
            <div
              ref={shutterWrapRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[26] flex flex-col overflow-hidden"
              style={{ opacity: 0 }}
            >
              {Array.from({ length: SHUTTER_SLAT_COUNT }).map((_, i) => (
                <div
                  key={`f2f3-shutter-${i}`}
                  ref={(el) => {
                    shutterSlatRefs.current[i] = el
                  }}
                  className="flex-1 will-change-transform"
                  style={{
                    backgroundColor: '#c4bdb0',
                    boxShadow: 'inset 0 -1px 0 rgba(70, 62, 48, 0.22)',
                    transform: 'scaleY(0)',
                    transformOrigin: 'bottom center',
                  }}
                />
              ))}
            </div>

            {/* ============================================================== */}
            {/* FRAME 2: AMALFI OPEN-WINDOW KITCHEN (BOTH MOBILE & DESKTOP)    */}
            {/* Stove drops in from top -> lands -> utensils reveal cleanly -> */}
            {/* Great Vibes yellow + orange contour headline types in!         */}
            {/* ============================================================== */}
            <div
              ref={f2WrapRef}
              className="absolute inset-0 z-[15] overflow-hidden will-change-transform shadow-[0_26px_70px_rgba(0,0,0,0.4)] bg-[#2b1f16]"
            >
              {/* Mobile Frame 2 (9:16 locked Amalfi plates) */}
              <div className="md:hidden absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                <img
                  src="/images/mobile-f2-amalfi-empty-4k.jpg"
                  alt="Empty rustic wooden kitchen counter with open arched stone window overlooking the Amalfi Coast"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                />
                <img
                  ref={mobileF2FullRef}
                  src="/images/mobile-f2-amalfi-4k.jpg"
                  alt="Rustic stone-arch kitchen overlooking the Amalfi Coast with black-and-yellow polka-dot gas stove, steaming red Dutch oven, sage green skillet, kettle, toaster oven, blender, and utensils"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center will-change-opacity"
                />
                <div
                  ref={mobileF2StoveShadowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 rounded-full blur-xl will-change-transform"
                  style={{
                    left: '50.5%',
                    top: '77.5%',
                    width: '48%',
                    height: '4.2%',
                    background:
                      'radial-gradient(ellipse at center, rgba(20,12,6,0.72) 0%, rgba(20,12,6,0) 75%)',
                  }}
                />
                <div
                  ref={mobileF2FloatingStoveRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-[8] overflow-hidden rounded-[4px] will-change-transform"
                  style={{
                    left: '28%',
                    top: '69.3%',
                    width: '45.5%',
                    height: '9.3%',
                    boxShadow: '0 22px 36px rgba(18, 10, 4, 0.55)',
                  }}
                >
                  <img
                    src="/images/mobile-f2-amalfi-4k.jpg"
                    alt=""
                    className="pointer-events-none absolute max-w-none"
                    style={{
                      width: '219.8%',
                      height: '1075.3%',
                      left: '-61.5%',
                      top: '-745.2%',
                    }}
                  />
                </div>
                <div ref={mobileF2FlameRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div
                    className="flame-glow-pulse absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl"
                    style={{
                      left: '38.5%',
                      top: '71.4%',
                      width: '18%',
                      height: '4.5%',
                      background:
                        'radial-gradient(ellipse at center, rgba(56,189,248,0.68) 0%, rgba(14,165,233,0.18) 60%, rgba(56,189,248,0) 85%)',
                    }}
                  />
                </div>
                <div ref={mobileF2SteamRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {[
                    { left: '36%', top: '57%', delay: '0s', w: '16%', h: '14%' },
                    { left: '41%', top: '53%', delay: '1.35s', w: '14%', h: '13%' },
                    { left: '34%', top: '60%', delay: '2.5s', w: '13%', h: '12%' },
                  ].map((w, i) => (
                    <span
                      key={`mf2-steam-${i}`}
                      style={{
                        left: w.left,
                        top: w.top,
                        width: w.w,
                        height: w.h,
                        animationDelay: w.delay,
                        background:
                          'radial-gradient(ellipse at center, rgba(255,252,244,0.54) 0%, rgba(255,252,244,0) 72%)',
                      }}
                      className="steam-wisp absolute rounded-full blur-xl"
                    />
                  ))}
                </div>
              </div>

              {/* Desktop Frame 2 (16:9 widescreen locked Amalfi plates) */}
              <div className="hidden md:block absolute left-1/2 top-1/2 aspect-[16/9] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                <img
                  src="/images/desktop-f2-amalfi-empty.jpg"
                  alt="Empty rustic wooden kitchen counter with open arched stone window overlooking the Amalfi Coast"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                />
                <img
                  ref={deskF2FullRef}
                  src="/images/desktop-f2-amalfi-full.jpg"
                  alt="Rustic stone-arch kitchen overlooking the Amalfi Coast with black-and-yellow polka-dot gas stove, steaming red Dutch oven, sage green skillet, kettle, toaster oven, blender, and utensils"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center will-change-opacity"
                />
                <div
                  ref={deskF2StoveShadowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 rounded-full blur-2xl will-change-transform"
                  style={{
                    left: '50.8%',
                    top: '90.5%',
                    width: '40%',
                    height: '6.5%',
                    background:
                      'radial-gradient(ellipse at center, rgba(20,12,6,0.72) 0%, rgba(20,12,6,0) 76%)',
                  }}
                />
                <div
                  ref={deskF2FloatingStoveRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-[8] overflow-hidden rounded-[6px] will-change-transform"
                  style={{
                    left: '31.75%',
                    top: '71.1%',
                    width: '38.25%',
                    height: '21.8%',
                    boxShadow: '0 26px 46px rgba(18, 10, 4, 0.56)',
                  }}
                >
                  <img
                    src="/images/desktop-f2-amalfi-full.jpg"
                    alt=""
                    className="pointer-events-none absolute max-w-none"
                    style={{
                      width: '261.44%',
                      height: '458.72%',
                      left: '-83.01%',
                      top: '-326.15%',
                    }}
                  />
                </div>
                <div ref={deskF2FlameRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div
                    className="flame-glow-pulse absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl"
                    style={{
                      left: '41.2%',
                      top: '73.5%',
                      width: '10%',
                      height: '8%',
                      background:
                        'radial-gradient(ellipse at center, rgba(56,189,248,0.68) 0%, rgba(14,165,233,0.18) 60%, rgba(56,189,248,0) 85%)',
                    }}
                  />
                </div>
                <div ref={deskF2SteamRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {[
                    { left: '38.5%', top: '48%', delay: '0s', w: '9%', h: '18%' },
                    { left: '42%', top: '43%', delay: '1.35s', w: '8%', h: '16%' },
                    { left: '36.5%', top: '52%', delay: '2.5s', w: '7%', h: '15%' },
                  ].map((w, i) => (
                    <span
                      key={`df2-steam-${i}`}
                      style={{
                        left: w.left,
                        top: w.top,
                        width: w.w,
                        height: w.h,
                        animationDelay: w.delay,
                        background:
                          'radial-gradient(ellipse at center, rgba(255,252,244,0.52) 0%, rgba(255,252,244,0) 72%)',
                      }}
                      className="steam-wisp absolute rounded-full blur-xl"
                    />
                  ))}
                </div>
              </div>

              {/* Shared Great Vibes yellow (#EFEE32) + orange (#EA580C) contour headline inside open arched window */}
              <div
                ref={f2HeadlineRef}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute top-[43%] left-1/2 z-10 w-[64%] -translate-x-1/2 -translate-y-1/2 text-center md:top-[38%] md:w-[52%] md:max-w-[720px]"
              >
                <h2
                  className="text-[clamp(1.95rem,7.6vw,2.7rem)] leading-[1.14] font-normal tracking-[0.005em] text-[#EFEE32] md:text-[clamp(2.9rem,4.7vw,4.6rem)]"
                  style={{
                    fontFamily: 'var(--font-script)',
                    WebkitTextStroke: '3.5px #EA580C',
                    paintOrder: 'stroke fill',
                    textShadow:
                      '0 3px 14px rgba(22, 18, 12, 0.42), 0 1px 4px rgba(234, 88, 12, 0.32)',
                  }}
                >
                  {[0, 1].map((lineIdx) => (
                    <span key={lineIdx} className="block whitespace-nowrap">
                      {FRAME2_HEADLINE_WORDS.map((word, idx) => {
                        if (word.line !== lineIdx) return null
                        const isLastWord = idx === FRAME2_HEADLINE_WORDS.length - 1
                        return (
                          <span
                            key={`${word.text}-${idx}`}
                            ref={(el) => {
                              f2HeadlineWordRefs.current[idx] = el
                            }}
                            className="inline-block mr-[0.2em] px-[2px] last:mr-0 will-change-[opacity,transform,filter]"
                          >
                            {word.text}
                            {isLastWord && (
                              <span
                                ref={f2CursorRef}
                                aria-hidden="true"
                                className="ml-[4px] inline-block h-[0.72em] w-[3px] align-middle rounded-[1px] border border-[#EA580C]/70 bg-[#EFEE32] animate-pulse"
                              />
                            )}
                          </span>
                        )
                      })}
                    </span>
                  ))}
                </h2>
              </div>
            </div>
          </div>

          {/* Gentle readability scrim so bright studio photos stay vibrant */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(180deg, rgba(210,223,239,0.18) 0%, rgba(210,223,239,0.0) 45%, rgba(210,223,239,0.22) 100%)',
            }}
          />

          {/* ================================================================ */}
          {/* SHARED FRAME 1 COPY OVERLAY (BOTH MOBILE & DESKTOP)              */}
          {/* ================================================================ */}
          <div
            ref={frame1CopyRef}
            className="pointer-events-none absolute inset-0 z-20 will-change-transform"
          >
            {/* "BEFORE EVERYTHING," (larger) + gap + "THE FLAME." (smaller slanted) */}
            <div
              ref={frame1HeadlineRef}
              style={{ opacity: 0 }}
              className="absolute top-[15.5%] left-1/2 w-full max-w-[400px] -translate-x-1/2 -translate-y-1/2 px-1 text-center md:top-[42%] md:left-[21.5%] md:max-w-[540px] md:px-4"
            >
              <h1
                className="leading-[0.98] font-bold uppercase tracking-[0.015em] text-[#EFEE32]"
                style={{
                  fontFamily: 'var(--font-poster)',
                  WebkitTextStroke: '3.5px #C81E1E',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 14px rgba(14, 32, 52, 0.28)',
                }}
              >
                {[0, 1].map((lineIdx) => (
                  <span
                    key={lineIdx}
                    className={[
                      'block whitespace-nowrap',
                      lineIdx === 0
                        ? 'text-[clamp(2.75rem,11.8vw,4.05rem)] md:text-[clamp(3.3rem,5.4vw,5.4rem)]'
                        : 'mt-3.5 text-[clamp(1.75rem,7.2vw,2.45rem)] md:mt-4 md:text-[clamp(2.1rem,3.3vw,3.35rem)]',
                    ].join(' ')}
                  >
                    {FRAME1_BLOCKOUT_WORDS.map((word, idx) => {
                      if (word.line !== lineIdx) return null
                      return (
                        <span
                          key={`${word.text}-${idx}`}
                          className={[
                            'relative inline-block overflow-hidden align-top last:mr-0 px-[3px] py-[2px]',
                            lineIdx === 0 ? 'mr-[0.15em]' : 'mr-[0.2em]',
                            word.italic ? 'pr-[9px]' : '',
                          ].join(' ')}
                        >
                          <span
                            ref={(el) => {
                              blockWordTextRefs.current[idx] = el
                            }}
                            style={{ opacity: 0 }}
                            className={['block', word.italic ? '-skew-x-[10deg]' : ''].join(' ')}
                          >
                            {word.text}
                          </span>
                          <span
                            aria-hidden="true"
                            ref={(el) => {
                              blockWordCurtainRefs.current[idx] = el
                            }}
                            style={{
                              backgroundColor: '#C81E1E',
                              transform: 'scaleY(0)',
                              transformOrigin: 'bottom center',
                            }}
                            className="pointer-events-none absolute inset-y-[4%] inset-x-0 rounded-[2px] will-change-transform"
                          />
                        </span>
                      )
                    })}
                  </span>
                ))}
              </h1>
            </div>

            {/* Compact transparent frosted glass numeric quantifier with marigold (#E8A731) contour border */}
            <div
              ref={quantifierRef}
              style={{ opacity: 0 }}
              className="absolute top-[34.5%] left-1/2 -translate-x-1/2 -translate-y-1/2 will-change-transform md:top-[64%] md:left-[21.5%]"
            >
              <div
                className="flex flex-col items-center justify-center rounded-[14px] border-[1.5px] border-[#E8A731] bg-white/25 px-4 py-1.5 text-center backdrop-blur-md shadow-[0_0_0_1px_rgba(232,167,49,0.28),0_6px_22px_rgba(14,32,52,0.12)] md:rounded-[18px] md:px-6 md:py-2.5"
                style={{ fontFamily: 'var(--font-quantifier)' }}
              >
                <span className="tabular-nums text-[1.45rem] font-semibold leading-none tracking-[-0.02em] text-[#111111] md:text-[2.1rem]">
                  {legacyYears}+
                </span>
                <span className="mt-0.5 whitespace-nowrap text-[0.68rem] font-medium leading-tight tracking-[0.01em] text-[#1a1a1a]/92 md:mt-1 md:text-[0.86rem]">
                  Years of Service and Legacy
                </span>
              </div>
            </div>
          </div>

          {/* Gentle scroll prompt */}
          <div
            ref={frame1HintRef}
            className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex whitespace-nowrap items-center gap-2 rounded-full border border-[#16213e]/12 bg-[#edf3fb]/88 px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.11em] text-[#16213e] backdrop-blur-md shadow-sm md:bottom-6 md:px-4 md:text-[11px]"
          >
            <span>Scroll to build</span>
            <ArrowDown className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#8b3e1b]" />
          </div>

          {/* Right-side clickable vertical 3-step stack indicator (desktop) */}
          <div
            aria-label="Interactive storyboard steps"
            className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3"
          >
            {STAGE_META.map((stage, idx) => {
              const active = idx === activeStage
              const passed = idx <= activeStage
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => scrollToProgress(stage.progress)}
                  title={stage.label}
                  aria-label={`Scroll to ${stage.label}`}
                  className="group flex cursor-pointer items-center gap-2 py-0.5"
                >
                  <span className="hidden rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] font-bold text-[#16213e] opacity-0 shadow-xs backdrop-blur-sm transition-opacity group-hover:opacity-100 md:inline">
                    {stage.label}
                  </span>
                  <span
                    style={{
                      backgroundColor: passed ? stage.accent : 'rgba(22,33,62,0.18)',
                      borderColor: active ? '#16213e' : 'rgba(22,33,62,0.2)',
                    }}
                    className={[
                      'block rounded-full border transition-all duration-300',
                      active ? 'h-[11px] w-7 shadow-sm' : 'h-[7px] w-6 group-hover:w-7',
                    ].join(' ')}
                  />
                </button>
              )
            })}
          </div>

          {/* Smooth bottom scroll-progress hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 left-0 z-30 h-[3px] bg-[#16213e]/10"
          >
            <div
              ref={scrollProgressRef}
              className="h-full origin-left bg-[#C81E1E]/85"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      </section>
    )
  }
)
