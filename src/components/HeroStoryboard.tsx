import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown } from 'lucide-react'
import { RECIPE_NOTES, type RecipeNote } from '../data/products'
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

const FRAME2_TYPEWRITER_WORDS = [
  'Every',
  'Flame,',
  'Every',
  'Pan,',
  'Every',
  'Spare.',
  'All',
  'Here.',
]

const FRAME2_HEADLINE_WORDS = [
  { text: 'Gaslight', italic: false, line: 0 },
  { text: 'your', italic: false, line: 0 },
  { text: 'indecisions', italic: true, line: 1 },
  { text: 'away!', italic: false, line: 1 },
]

const FRAME1_BLOCKOUT_WORDS = [
  { text: 'Before', italic: false, line: 0 },
  { text: 'everything,', italic: false, line: 0 },
  { text: 'the', italic: true, line: 1 },
  { text: 'flame.', italic: true, line: 1 },
]

const SHUTTER_SLAT_COUNT = 12

/**
 * Tight normalized (0..1) cutout polygon matching the polka-dot stove box & lit flame
 * inside mobile-hero-stove-4k.jpg (9:16 locked box). Zero wave lines draw inside it.
 */
const FRAME1_STOVE_CUTOUT: readonly WavePoint[] = [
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

const FRAME1_WAVE_CUTOUTS = [FRAME1_STOVE_CUTOUT] as const

const STAGE_META = [
  { id: 'stove', label: 'Blue flame', accent: '#38bdf8', progress: 0.0 },
  { id: 'spread', label: 'The spread', accent: '#dc5042', progress: 0.56 },
  { id: 'cabinets', label: 'Gaslight', accent: '#f4cf5d', progress: 0.94 },
]

export const HeroStoryboard = forwardRef<HeroStoryboardHandle, HeroStoryboardProps>(
  function HeroStoryboard({ preloaderDone, onShopClick, onAddRecipeBundle }, ref) {
    const [activeStage, setActiveStage] = useState(0)
    const [addedTicket, setAddedTicket] = useState<string | null>(null)
    const [legacyYears, setLegacyYears] = useState(0)

    const trackRef = useRef<HTMLElement>(null)
    const parallaxRef = useRef<HTMLDivElement>(null)
    const scrollProgressRef = useRef<HTMLDivElement>(null)

    // Stage layers
    const frame1WrapRef = useRef<HTMLDivElement>(null)
    const frame2WrapRef = useRef<HTMLDivElement>(null)
    const mobileF2WrapRef = useRef<HTMLDivElement>(null)
    const mobileF2FullRef = useRef<HTMLImageElement>(null)
    const mobileF2CounterMaskRef = useRef<HTMLDivElement>(null)
    const mobileF2FloatingStoveRef = useRef<HTMLDivElement>(null)
    const mobileF2StoveShadowRef = useRef<HTMLDivElement>(null)
    const mobileF2LeftShutterRef = useRef<HTMLDivElement>(null)
    const mobileF2RightShutterRef = useRef<HTMLDivElement>(null)
    const mobileF2SteamRef = useRef<HTMLDivElement>(null)
    const mobileF2FlameRef = useRef<HTMLDivElement>(null)
    const mobileF2HeadlineRef = useRef<HTMLDivElement>(null)
    const mobileF2HeadlineWordRefs = useRef<(HTMLSpanElement | null)[]>([])
    const mobileF2CursorRef = useRef<HTMLSpanElement>(null)
    const mobileStackBackdropRef = useRef<HTMLDivElement>(null)
    const mobileStackAccentRef = useRef<HTMLDivElement>(null)
    const mobileF3WrapRef = useRef<HTMLDivElement>(null)
    const mobileF3VideoRef = useRef<HTMLVideoElement>(null)
    const mobileF3CopyRef = useRef<HTMLDivElement>(null)
    const frame2BaseRef = useRef<HTMLImageElement>(null)
    const frame2LeftWingRef = useRef<HTMLDivElement>(null)
    const frame2RightWingRef = useRef<HTMLDivElement>(null)
    const frame2FullLockRef = useRef<HTMLImageElement>(null)
    const frame2SteamRef = useRef<HTMLDivElement>(null)
    const frame3WrapRef = useRef<HTMLDivElement>(null)

    // Typography & UI refs
    const frame1CopyRef = useRef<HTMLDivElement>(null)
    const frame1HintRef = useRef<HTMLDivElement>(null)
    const mobileQuantifierRef = useRef<HTMLDivElement>(null)
    const mobileFrame1HeadlineRef = useRef<HTMLDivElement>(null)
    const mobileBlockWordTextRefs = useRef<(HTMLSpanElement | null)[]>([])
    const mobileBlockWordCurtainRefs = useRef<(HTMLSpanElement | null)[]>([])
    const mobileFrame2WordsWrapRef = useRef<HTMLDivElement>(null)
    const mobileFrame2WordRefs = useRef<(HTMLSpanElement | null)[]>([])
    const mobileShutterWrapRef = useRef<HTMLDivElement>(null)
    const mobileShutterSlatRefs = useRef<(HTMLDivElement | null)[]>([])
    const ticketsRailRef = useRef<HTMLDivElement>(null)
    const doorNotesRef = useRef<HTMLDivElement>(null)
    const frame3CopyRef = useRef<HTMLDivElement>(null)
    const frame3SubRef = useRef<HTMLDivElement>(null)

    // Mobile-only Frame 1 post-preloader intro:
    // 1) Transparent glass numeric quantifier counts 0+ -> 75+ (matching reference video)
    // 2) "Before everything, the flame." plays the Osmo block-out text reveal animation
    useEffect(() => {
      if (!preloaderDone) return
      if (window.innerWidth >= 768) return

      const counter = { val: 0 }
      const qEl = mobileQuantifierRef.current
      const hEl = mobileFrame1HeadlineRef.current
      const texts = mobileBlockWordTextRefs.current
      const curtains = mobileBlockWordCurtainRefs.current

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

      // Exact osmo-block-out-text-reveal choreography:
      // Each block grows up vertically -> snaps word visible underneath -> sweeps right to vanish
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

    // Subtle real-time 2.5D mouse parallax across the whole viewport (desktop fine pointer only)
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

    // Master interactive scroll-driven GSAP ScrollTrigger choreography
    useEffect(() => {
      const track = trackRef.current
      if (!track) return

      const ctx = gsap.context(() => {
        /* ---------------------- Initial Start State ---------------------- */
        gsap.set(frame1WrapRef.current, { opacity: 1, scale: 1 })
        gsap.set(frame2WrapRef.current, { opacity: 0, scale: 1.0, yPercent: 0 })
        const f2HeadlineWords = mobileF2HeadlineWordRefs.current.filter(
          Boolean
        ) as HTMLSpanElement[]

        gsap.set(mobileF2WrapRef.current, {
          opacity: 0,
          scale: 1.0,
          yPercent: 0,
          borderRadius: 0,
        })
        gsap.set(mobileF2FullRef.current, { opacity: 1, scale: 1.0, y: 0 })
        // Warm soft veil hides utensils until the stove lands & window doors swing open
        gsap.set(mobileF2CounterMaskRef.current, { opacity: 0.94 })
        // Stove starts scaled down off-screen TOP ready to descend through the 3 scroll beats
        gsap.set(mobileF2FloatingStoveRef.current, {
          y: '-82vh',
          scale: 0.64,
          opacity: 0,
        })
        gsap.set(mobileF2StoveShadowRef.current, { opacity: 0, scale: 0.45 })
        // Wooden arched window shutters start CLOSED
        gsap.set(mobileF2LeftShutterRef.current, { rotateY: 0 })
        gsap.set(mobileF2RightShutterRef.current, { rotateY: 0 })
        gsap.set(mobileF2SteamRef.current, { opacity: 0 })
        gsap.set(mobileF2FlameRef.current, { opacity: 0 })
        gsap.set(mobileF2HeadlineRef.current, { opacity: 0 })
        gsap.set(mobileF2CursorRef.current, { opacity: 0 })
        if (f2HeadlineWords.length > 0) {
          gsap.set(f2HeadlineWords, { opacity: 0, y: 10, filter: 'blur(4px)' })
        }
        gsap.set(mobileStackBackdropRef.current, { opacity: 0 })
        gsap.set(mobileStackAccentRef.current, {
          opacity: 0,
          yPercent: 0,
          scale: 0.94,
          borderRadius: 20,
        })
        gsap.set(mobileF3WrapRef.current, {
          opacity: 0,
          scale: 0.88,
          yPercent: -4,
          borderRadius: 22,
        })
        gsap.set(mobileF3CopyRef.current, { opacity: 0, y: 18 })
        gsap.set(frame2BaseRef.current, { opacity: 1 })
        // Left appliances (kettle, mixer grinder, brass lantern) staged off-screen LEFT
        gsap.set(frame2LeftWingRef.current, { xPercent: -38, opacity: 0 })
        // Right appliances (sandwich maker, toaster, cutlery crock, spice canisters) staged off-screen RIGHT
        gsap.set(frame2RightWingRef.current, { xPercent: 38, opacity: 0 })
        // Final full seamless lock image (zero feathering seams once both sides land!)
        gsap.set(frame2FullLockRef.current, { opacity: 0 })
        gsap.set(frame2SteamRef.current, { opacity: 0 })
        // Frame 3 staged zoomed-in for true camera dolly zoom-out
        gsap.set(frame3WrapRef.current, { opacity: 0, scale: 1.32 })

        // Sticky notes staged off-screen TOP, horizontally dead-center between both cabinets
        gsap.set(ticketsRailRef.current, { y: '-140%', opacity: 0, pointerEvents: 'none' })

        const isMobileViewport = window.innerWidth < 768
        const f2Words = mobileFrame2WordRefs.current.filter(Boolean) as HTMLSpanElement[]

        gsap.set(frame1CopyRef.current, { opacity: 1, y: 0 })
        gsap.set(frame1HintRef.current, { opacity: 1, y: 0 })
        gsap.set(doorNotesRef.current, { opacity: 0, pointerEvents: 'none' })
        if (mobileFrame2WordsWrapRef.current) {
          gsap.set(mobileFrame2WordsWrapRef.current, { opacity: 0 })
        }
        if (f2Words.length > 0) {
          gsap.set(f2Words, { opacity: 0, y: 12, filter: 'blur(4px)' })
        }
        // On mobile, Frame 3 headline enters from off-screen top; desktop stays untouched
        gsap.set(
          frame3CopyRef.current,
          isMobileViewport
            ? { opacity: 0, y: '-36vh', scale: 0.98 }
            : { opacity: 0, y: 26, scale: 0.96 }
        )
        gsap.set(frame3SubRef.current, { opacity: 0, y: 18, pointerEvents: 'none' })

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
              else if (p < 0.72) setActiveStage(1)
              else setActiveStage(2)
            },
          },
        })

        /* ================================================================== */
        /* [0 → 18] FRAME 1 -> FRAME 2                                        */
        /* - Mobile (<768px): Shutter removed — continuous stove-pivot        */
        /*   levitation directly into the 9:16 Amalfi stone-arch kitchen!     */
        /* - Desktop (>=768px): Original smooth crossfade (untouched)         */
        /* ================================================================== */
        const shutterSlats = mobileShutterSlatRefs.current.filter(Boolean) as HTMLDivElement[]
        if (mobileShutterWrapRef.current) {
          gsap.set(mobileShutterWrapRef.current, { opacity: 0 })
        }
        if (shutterSlats.length > 0) {
          gsap.set(shutterSlats, { scaleY: 0, transformOrigin: 'bottom center' })
        }

        tl.to(frame1HintRef.current, { opacity: 0, y: -12, duration: 5, ease: 'power1.in' }, 1)

        if (isMobileViewport) {
          // Crossfade into closed-shutter empty Amalfi Frame 2 space (no shutter wipe transition!)
          tl.to(frame1CopyRef.current, { opacity: 0, y: -20, duration: 6, ease: 'power2.in' }, 3)
          tl.to(frame1WrapRef.current, { opacity: 0, duration: 8, ease: 'power2.inOut' }, 5)
          tl.to(mobileF2WrapRef.current, { opacity: 1, duration: 8, ease: 'power2.inOut' }, 6)

          // SCROLL 1 [8 -> 17]: Scaled-down stove enters upper Frame 2 space from TOP
          tl.to(
            mobileF2FloatingStoveRef.current,
            { opacity: 1, duration: 3, ease: 'power1.out' },
            8
          )
          tl.to(
            mobileF2FloatingStoveRef.current,
            { y: '-44vh', scale: 0.72, duration: 9, ease: 'power2.out' },
            8
          )
          tl.to(
            mobileF2StoveShadowRef.current,
            { opacity: 0.18, scale: 0.58, duration: 9, ease: 'power1.out' },
            8
          )

          // SCROLL 2 [17 -> 26]: Stove glides smoothly into MID-FRAME of Frame 2
          tl.to(
            mobileF2FloatingStoveRef.current,
            { y: '-22vh', scale: 0.88, duration: 9, ease: 'power2.inOut' },
            17
          )
          tl.to(
            mobileF2StoveShadowRef.current,
            { opacity: 0.42, scale: 0.82, duration: 9, ease: 'power1.inOut' },
            17
          )

          // SCROLL 3 [26 -> 35]: Stove descends & lands solidly onto the wooden counter
          tl.to(
            mobileF2FloatingStoveRef.current,
            { y: 0, scale: 1.0, duration: 9, ease: 'power3.out' },
            26
          )
          tl.to(
            mobileF2StoveShadowRef.current,
            { opacity: 0.72, scale: 1.0, duration: 9, ease: 'power2.out' },
            26
          )

          // SCROLL 4 [35 -> 47]: Wooden window doors swing WIDE OPEN & ALL utensils materialize!
          tl.to(
            mobileF2LeftShutterRef.current,
            { rotateY: -108, duration: 10, ease: 'power3.inOut' },
            35
          )
          tl.to(
            mobileF2RightShutterRef.current,
            { rotateY: 108, duration: 10, ease: 'power3.inOut' },
            35
          )
          tl.to(
            mobileF2CounterMaskRef.current,
            { opacity: 0, duration: 9, ease: 'power2.out' },
            36
          )
          tl.to(
            mobileF2FloatingStoveRef.current,
            { opacity: 0, duration: 5, ease: 'none' },
            42
          )
          tl.to(
            mobileF2StoveShadowRef.current,
            { opacity: 0, duration: 5, ease: 'none' },
            42
          )
          tl.to(mobileF2FlameRef.current, { opacity: 1, duration: 6, ease: 'power2.out' }, 41)
          tl.to(mobileF2SteamRef.current, { opacity: 1, duration: 8, ease: 'power2.out' }, 42)

          // SCROLL 5 [47 -> 56]: Butter-yellow typewriter headline appears in open window
          tl.set(mobileF2HeadlineRef.current, { opacity: 1 }, 47)
          tl.to(mobileF2CursorRef.current, { opacity: 1, duration: 1.5 }, 47)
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
          tl.to(mobileF2CursorRef.current, { opacity: 0, duration: 2.5 }, 57)

          // Osmo Stacked Cards Transition (Frame 2 -> untouched Frame 3 Bronze/Steel/Ceramic)
          tl.to(mobileStackBackdropRef.current, { opacity: 1, duration: 4, ease: 'none' }, 60)
          tl.set(mobileStackAccentRef.current, { opacity: 1 }, 60)
          tl.set(mobileF3WrapRef.current, { opacity: 1 }, 60)

          tl.to(
            mobileF2WrapRef.current,
            { scale: 0.92, yPercent: 4, borderRadius: 20, duration: 7, ease: 'power2.out' },
            60
          )
          tl.to(
            mobileStackAccentRef.current,
            { scale: 0.95, yPercent: 1, duration: 7, ease: 'power2.out' },
            60
          )
          tl.to(
            mobileF3WrapRef.current,
            { scale: 0.9, yPercent: -2, duration: 7, ease: 'power2.out' },
            60
          )

          tl.to(
            mobileF2WrapRef.current,
            { yPercent: 108, duration: 10, ease: 'power3.in' },
            67
          )
          tl.to(
            mobileStackAccentRef.current,
            { yPercent: 108, duration: 10, ease: 'power3.in' },
            70
          )
          tl.to(
            mobileF3WrapRef.current,
            { scale: 1, yPercent: 0, borderRadius: 0, duration: 12, ease: 'power3.out' },
            73
          )
          tl.to(
            mobileF3CopyRef.current,
            { opacity: 1, y: 0, duration: 9, ease: 'power3.out' },
            78
          )
        } else {
          tl.to(frame1CopyRef.current, { opacity: 0, y: -26, duration: 10, ease: 'power2.in' }, 7)
          // Smooth transition into Frame 2 base (center stove + open upper cabinets, NO side appliances yet, NO text tag!)
          tl.to(frame2WrapRef.current, { opacity: 1, duration: 12, ease: 'power2.inOut' }, 8)
          tl.to(frame1WrapRef.current, { opacity: 0, scale: 0.985, duration: 11, ease: 'power2.inOut' }, 10)
        }

        /* ================================================================== */
        /* [19 → 39] LEFT WING ARRIVES FROM LEFT (kettle, mixer, lantern)     */
        /* ================================================================== */
        tl.to(
          frame2LeftWingRef.current,
          { opacity: 1, duration: 5, ease: 'power1.out' },
          19
        )
        tl.to(
          frame2LeftWingRef.current,
          { xPercent: 0, duration: 20, ease: 'power3.out' },
          19
        )

        /* ================================================================== */
        /* [39 → 59] RIGHT WING ARRIVES FROM RIGHT + STICKY NOTES FROM TOP    */
        /*           into the EXACT MIDDLE between both upper cabinets!       */
        /* ================================================================== */
        tl.to(
          frame2RightWingRef.current,
          { opacity: 1, duration: 5, ease: 'power1.out' },
          38
        )
        tl.to(
          frame2RightWingRef.current,
          { xPercent: 0, duration: 20, ease: 'power3.out' },
          38
        )

        // Sticky notes drop straight down from off-screen top at the exact same time!
        tl.to(
          ticketsRailRef.current,
          { opacity: 1, duration: 5, ease: 'power1.out' },
          38
        )
        tl.to(
          ticketsRailRef.current,
          { y: '0%', pointerEvents: 'auto', duration: 20, ease: 'power3.out' },
          38
        )

        // Mobile-only Apple-style word-by-word typewriter reveal below Frame 2 animation
        if (isMobileViewport && mobileFrame2WordsWrapRef.current && f2Words.length > 0) {
          tl.to(
            mobileFrame2WordsWrapRef.current,
            { opacity: 1, duration: 3, ease: 'none' },
            28
          )
          tl.to(
            f2Words,
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 5.5,
              stagger: 2.8,
              ease: 'power2.out',
            },
            29
          )
        }

        // Seamless full-frame photographic lock & live steam once both wings land cleanly
        tl.to(frame2FullLockRef.current, { opacity: 1, duration: 7, ease: 'power2.out' }, 54)
        tl.to(frame2SteamRef.current, { opacity: 1, duration: 8, ease: 'power2.out' }, 54)

        // Brief composed hold [61 → 67] with zero text tag over Frame 2!
        tl.to(frame2WrapRef.current, { scale: 1.02, duration: 6, ease: 'none' }, 61)

        /* ================================================================== */
        /* [67 → 85] SAME CAMERA DOLLY ZOOM-OUT → FRAME 3                     */
        /*           ("Gaslight your indecisions away." replaces Open doors!) */
        /* ================================================================== */
        // Retract top floating sticky notes cleanly so Frame 3 shows them taped to the doors instead
        tl.to(
          ticketsRailRef.current,
          { y: '-125%', opacity: 0, pointerEvents: 'none', duration: 10, ease: 'power2.in' },
          64
        )
        if (isMobileViewport && mobileFrame2WordsWrapRef.current) {
          tl.to(
            mobileFrame2WordsWrapRef.current,
            { opacity: 0, y: 12, duration: 7, ease: 'power2.in' },
            64
          )
        }

        // True camera dolly zoom-out → Frame 3 (DESKTOP ONLY; completely removed on mobile!)
        if (!isMobileViewport) {
          tl.to(
            frame2WrapRef.current,
            { scale: 0.78, opacity: 0, yPercent: 3, duration: 17, ease: 'power2.inOut' },
            67
          )
          tl.to(
            frame3WrapRef.current,
            { opacity: 1, scale: 1.0, duration: 18, ease: 'power2.inOut' },
            68
          )
          tl.to(
            doorNotesRef.current,
            { opacity: 1, pointerEvents: 'auto', duration: 8, ease: 'power2.out' },
            74
          )

          // Frame 3 Headline: "Gaslight your indecisions away."
          tl.to(
            frame3CopyRef.current,
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 11,
              ease: 'power3.out',
            },
            76
          )
          tl.to(
            frame3SubRef.current,
            { opacity: 1, y: 0, pointerEvents: 'auto', duration: 9, ease: 'power2.out' },
            80
          )
        }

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
      jumpToRecipes: () => scrollToProgress(0.60),
      jumpToStage: (stageIndex: number) => {
        const meta = STAGE_META[Math.max(0, Math.min(STAGE_META.length - 1, stageIndex))]
        scrollToProgress(meta.progress)
      },
    }))

    const handleTicketClick = (note: RecipeNote) => {
      onAddRecipeBundle(note.bundleIds, note.title)
      setAddedTicket(note.number)
      window.setTimeout(() => {
        setAddedTicket((cur) => (cur === note.number ? null : cur))
      }, 1300)
    }

    return (
      <section
        ref={trackRef}
        id="home"
        aria-label="Bombay Gaslight interactive scroll storyboard"
        className="relative h-[440vh] w-full bg-[#d2dfef] md:h-[440vh]"
      >
        {/* Pinned sticky full-viewport stage (sits cleanly below 42px mobile top bar) */}
        <div className="studio-backdrop sticky top-[42px] h-[calc(100svh-42px)] min-h-[520px] w-full overflow-hidden md:top-0 md:h-[100svh] md:min-h-[600px]">
          {/* Mobile-only interactive wave lines background across Frames 1 & 2 (osmo reference) */}
          <InteractiveWaveLines />

          {/* Mouse-move 2.5D parallax wrapper */}
          <div ref={parallaxRef} className="absolute inset-0 will-change-transform md:inset-[-16px]">
            {/* ============================================================== */}
            {/* FRAME 1: Before everything, the flame.                         */}
            {/* - Mobile (<768px): Full-screen 4K polka-dot stove portrait     */}
            {/* - Desktop (>=768px): Original hero-2-stove.jpg (untouched)     */}
            {/* ============================================================== */}
            <div ref={frame1WrapRef} className="absolute inset-0 will-change-transform">
              {/* Mobile-only full-screen 4K polka-dot stove with glossy marigold gaslighter */}
              <div className="md:hidden absolute inset-0 overflow-hidden">
                {/* Locked 9:16 stage so wave-line silhouette mask stays pixel-aligned with the stove on every phone */}
                <div className="absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                  <img
                    src="/images/mobile-hero-stove-4k.jpg"
                    alt="Black and yellow polka-dot three-burner gas stove with live electric-blue flame and marigold gaslighter"
                    className="h-full w-full object-cover object-center"
                  />

                  {/* Wave lines end cleanly at the stove box via native canvas destination-out */}
                  <InteractiveWaveLines
                    strokeColor="rgba(255, 250, 240, 0.28)"
                    className="z-10"
                    cutoutPolygons={FRAME1_WAVE_CUTOUTS}
                  />

                  {/* Subtle pulsing electric-blue flame glow locked to the lit left burner */}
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

              {/* Desktop-only original Frame 1 canvas (completely untouched) */}
              <div className="hidden md:block hero-stage-canvas">
                <img
                  src="/images/hero-2-stove.jpg"
                  alt="Three-burner matte black glass and brass gas stove with live electric-blue flames"
                  className="h-full w-full object-cover"
                />

                {/* Pulsing electric-blue flame glow locked to left & right burners */}
                <div
                  aria-hidden="true"
                  className="flame-glow-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                  style={{
                    left: '36.2%',
                    top: '67.5%',
                    width: '13%',
                    height: '12%',
                    background:
                      'radial-gradient(ellipse at center, rgba(56,189,248,0.52) 0%, rgba(14,165,233,0.10) 60%, rgba(56,189,248,0) 80%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="flame-glow-pulse pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                  style={{
                    left: '63.8%',
                    top: '67.5%',
                    width: '13%',
                    height: '12%',
                    animationDelay: '0.45s',
                    background:
                      'radial-gradient(ellipse at center, rgba(56,189,248,0.52) 0%, rgba(14,165,233,0.10) 60%, rgba(56,189,248,0) 80%)',
                  }}
                />
              </div>
            </div>

            {/* ============================================================== */}
            {/* MOBILE-ONLY STACKED CARDS BACKDROP + FRAME 3 BRONZE/STEEL      */}
            {/* Matches osmo-stacked-cards-page-transition-1440x900.mp4        */}
            {/* ============================================================== */}
            <div
              ref={mobileStackBackdropRef}
              aria-hidden="true"
              className="md:hidden pointer-events-none absolute inset-0 z-[12] bg-[#07160f]"
              style={{ opacity: 0 }}
            />

            {/* Frame 3 (Mobile): Emerald spotlight studio + live steaming copper/bronze video */}
            <div
              ref={mobileF3WrapRef}
              className="md:hidden absolute inset-0 z-[13] overflow-hidden will-change-transform"
              style={{
                opacity: 0,
                background:
                  'radial-gradient(ellipse 85% 58% at 50% 6%, rgba(235, 190, 92, 0.24) 0%, rgba(16, 66, 40, 0.96) 52%, #082315 100%)',
              }}
            >
              {/* Soft overhead golden spotlight cone descending onto the bronze thali set */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[58%]"
                style={{
                  background:
                    'conic-gradient(from 180deg at 50% -10%, transparent 152deg, rgba(244, 204, 112, 0.18) 174deg, rgba(255, 224, 148, 0.28) 180deg, rgba(244, 204, 112, 0.18) 186deg, transparent 208deg)',
                  filter: 'blur(10px)',
                }}
              />

              {/* Full-screen native 1080p 9:16 orbiting bronze cookware + real water caustics & steam */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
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
                {/* Seamless live water patch removes bottom-right Gemini sparkle with zero crop */}
                <VideoWatermarkHeal videoRef={mobileF3VideoRef} />
              </div>

              {/* Headline above the bronze dinner set (clean upper emerald wall) */}
              <div
                ref={mobileF3CopyRef}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute top-[19%] left-1/2 z-10 w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 px-5 text-center will-change-transform"
              >
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#f4d07a]">
                  Crafted To Last
                </p>
                <h2
                  className="font-editorial text-[clamp(2rem,7.2vw,2.65rem)] leading-[1.06] font-bold tracking-[-0.025em] text-[#fffaf0]"
                  style={{ textShadow: '0 4px 20px rgba(4, 34, 18, 0.55)' }}
                >
                  Bronze, Steel, Ceramic
                  <span className="mt-1 block italic font-semibold text-[#f7d889]">
                    all under one hood.
                  </span>
                </h2>
              </div>
            </div>

            {/* Middle peeking stacked transition card (warm terracotta-marigold matching Osmo orange card) */}
            <div
              ref={mobileStackAccentRef}
              aria-hidden="true"
              className="md:hidden pointer-events-none absolute inset-0 z-[14] will-change-transform shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
              style={{
                opacity: 0,
                background: 'linear-gradient(180deg, #d86228 0%, #c4511d 100%)',
              }}
            />

            {/* ============================================================== */}
            {/* MOBILE-ONLY FRAME 2 (<768px): 9:16 4K Amalfi Coastal Kitchen   */}
            {/* Polka-dot stove levitates directly from Frame 1 onto the warm  */}
            {/* wooden counter, followed by live flame, steam & window text!   */}
            {/* ============================================================== */}
            <div
              ref={mobileF2WrapRef}
              className="md:hidden absolute inset-0 z-[15] overflow-hidden will-change-transform shadow-[0_26px_70px_rgba(0,0,0,0.4)] bg-[#2b1f16]"
            >
              {/* Locked 9:16 4K Amalfi coastal stone-arch kitchen */}
              <div className="absolute left-1/2 top-1/2 aspect-[9/16] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2">
                <img
                  ref={mobileF2FullRef}
                  src="/images/mobile-f2-amalfi-4k.jpg"
                  alt="Rustic stone-arch kitchen overlooking the Amalfi Coast with black-and-yellow polka-dot gas stove, steaming red Dutch oven, sage green skillet, kettle, toaster oven, blender, and utensils"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center will-change-transform"
                />

                {/* Soft warm rustic veil keeping counter utensils hidden until the stove lands & window doors open */}
                <div
                  ref={mobileF2CounterMaskRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-[56%] bottom-[16%] backdrop-blur-[10px]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(168,128,88,0.28) 0%, rgba(122,82,46,0.72) 48%, rgba(92,58,32,0.82) 100%)',
                    WebkitMaskImage:
                      'linear-gradient(180deg, transparent 0%, black 18%, black 82%, transparent 100%)',
                    maskImage:
                      'linear-gradient(180deg, transparent 0%, black 18%, black 82%, transparent 100%)',
                  }}
                />

                {/* 3D Wooden Arched Window Shutters (closed during stove drop -> swing wide open on Scroll 4!) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute overflow-hidden"
                  style={{
                    left: '29.5%',
                    right: '29.5%',
                    top: '24.2%',
                    height: '39.6%',
                    borderTopLeftRadius: '110px',
                    borderTopRightRadius: '110px',
                    perspective: '900px',
                  }}
                >
                  {/* Left hinged wooden shutter door */}
                  <div
                    ref={mobileF2LeftShutterRef}
                    className="absolute inset-y-0 left-0 w-1/2 origin-left will-change-transform shadow-[inset_-2px_0_6px_rgba(32,18,8,0.45)]"
                    style={{
                      background:
                        'repeating-linear-gradient(90deg, #7e4e2a 0px, #6e4222 14px, #85542f 15px, #724525 28px)',
                      borderRight: '1px solid rgba(28, 16, 8, 0.55)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <span className="absolute inset-x-[14%] top-[18%] h-[2px] bg-[#2a1a10]/55" />
                    <span className="absolute inset-x-[14%] bottom-[22%] h-[2px] bg-[#2a1a10]/55" />
                    <span className="absolute right-[10%] top-1/2 h-6 w-1.5 -translate-y-1/2 rounded-full bg-[#24160e]/80" />
                  </div>

                  {/* Right hinged wooden shutter door */}
                  <div
                    ref={mobileF2RightShutterRef}
                    className="absolute inset-y-0 right-0 w-1/2 origin-right will-change-transform shadow-[inset_2px_0_6px_rgba(32,18,8,0.45)]"
                    style={{
                      background:
                        'repeating-linear-gradient(90deg, #724525 0px, #85542f 14px, #6e4222 15px, #7e4e2a 28px)',
                      borderLeft: '1px solid rgba(28, 16, 8, 0.55)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <span className="absolute inset-x-[14%] top-[18%] h-[2px] bg-[#2a1a10]/55" />
                    <span className="absolute inset-x-[14%] bottom-[22%] h-[2px] bg-[#2a1a10]/55" />
                    <span className="absolute left-[10%] top-1/2 h-6 w-1.5 -translate-y-1/2 rounded-full bg-[#24160e]/80" />
                  </div>
                </div>

                {/* Growing landing shadow on the wooden counter underneath the descending stove */}
                <div
                  ref={mobileF2StoveShadowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 rounded-full blur-xl will-change-transform"
                  style={{
                    left: '50.5%',
                    top: '77.5%',
                    width: '48%',
                    height: '4.2%',
                    background: 'radial-gradient(ellipse at center, rgba(20,12,6,0.72) 0%, rgba(20,12,6,0) 75%)',
                  }}
                />

                {/* Animated polka-dot stove descending from TOP -> mid-frame -> lands squarely on counter! */}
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

                {/* Pulsing electric-blue flame glow locked beneath the red Dutch oven pot */}
                <div
                  ref={mobileF2FlameRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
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

                {/* Soft continuous steam wisps rising from the crimson red Dutch oven pot toward the open arched window */}
                <div
                  ref={mobileF2SteamRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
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

                {/* Sunlit butter-yellow typewriter headline inside the open arched window view (matches 1000051385.mp4) */}
                <div
                  ref={mobileF2HeadlineRef}
                  style={{ opacity: 0 }}
                  className="pointer-events-none absolute top-[43%] left-1/2 z-10 w-[56%] -translate-x-1/2 -translate-y-1/2 text-center"
                >
                  <h2
                    className="font-editorial text-[clamp(1.6rem,6.2vw,2.2rem)] leading-[1.08] font-black tracking-[-0.025em] text-[#f4cf5d]"
                    style={{
                      textShadow:
                        '0 3px 16px rgba(22, 18, 12, 0.52), 0 1px 4px rgba(22, 18, 12, 0.42)',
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
                                mobileF2HeadlineWordRefs.current[idx] = el
                              }}
                              className={[
                                'inline-block mr-[0.22em] last:mr-0 will-change-[opacity,transform,filter]',
                                word.italic ? 'italic' : '',
                              ].join(' ')}
                            >
                              {word.text}
                              {isLastWord && (
                                <span
                                  ref={mobileF2CursorRef}
                                  aria-hidden="true"
                                  className="ml-[3px] inline-block h-[0.82em] w-[3px] align-middle rounded-[1px] bg-[#f4cf5d] animate-pulse"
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

            {/* ============================================================== */}
            {/* FRAME 2 (DESKTOP >=768px — completely untouched!)              */}
            {/* Clean pixel-locked stove-only base + PURE TRANSPARENT          */}
            {/* difference-keyed Left & Right appliance swoops (ZERO boxes!)   */}
            {/* ============================================================== */}
            <div ref={frame2WrapRef} className="hidden md:block absolute inset-0 will-change-transform">
              {/* Responsive 16:9 canvas keeps every pixel locked & uncropped on mobile */}
              <div className="hero-stage-canvas overflow-hidden">
                {/* Clean base plate: open cabinets, sunlit wall, real marble + center stove, cooker & copper pan (full handle!) */}
                <img
                  ref={frame2BaseRef}
                  src="/images/hero-4-stove-only.jpg"
                  alt=""
                  className="h-full w-full object-cover"
                />

                {/* LEFT APPLIANCES (pure transparent cutout — zero boxes, zero halos!): Kettle, Mixer Grinder + Jars & Brass Lantern */}
                <div
                  ref={frame2LeftWingRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                  style={{
                    filter: 'drop-shadow(0 12px 18px rgba(22, 33, 62, 0.14))',
                  }}
                >
                  <img
                    src="/images/layer-left-appliances.png"
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* RIGHT APPLIANCES (pure transparent cutout — zero boxes, zero halos!): Sandwich Maker, Toaster, Cutlery & Canisters */}
                <div
                  ref={frame2RightWingRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                  style={{
                    filter: 'drop-shadow(0 12px 18px rgba(22, 33, 62, 0.14))',
                  }}
                >
                  <img
                    src="/images/layer-right-appliances.png"
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Final full-resolution seamless lock once both swoops land (restores full natural shadows!) */}
                <img
                  ref={frame2FullLockRef}
                  src="/images/hero-4-full-spread.jpg"
                  alt="Abundant colorful luxury kitchen counter fully styled with kettle, sandwich maker, mixer grinder, pressure cooker, cutlery, and gas stove"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />

                {/* Subtle continuous steam wisps above stove & copper pan */}
                <div ref={frame2SteamRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {[
                    { left: '41%', top: '34%', delay: '0s', w: '6%', h: '18%' },
                    { left: '57%', top: '36%', delay: '1.3s', w: '7%', h: '20%' },
                    { left: '49%', top: '33%', delay: '2.4s', w: '5%', h: '16%' },
                  ].map((w, i) => (
                    <span
                      key={i}
                      style={{
                        left: w.left,
                        top: w.top,
                        width: w.w,
                        height: w.h,
                        animationDelay: w.delay,
                        background:
                          'radial-gradient(ellipse at center, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 70%)',
                      }}
                      className="steam-wisp absolute rounded-full blur-xl"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* FRAME 3 (DESKTOP >=768px only — removed on mobile):            */}
            {/* Same camera dolly zoom-out → Wide open cabinets                */}
            {/*          with the 3 recipe sticky notes stuck to the doors!    */}
            {/* ============================================================== */}
            <div ref={frame3WrapRef} className="hidden md:block absolute inset-0 will-change-transform">
              <div className="hero-stage-canvas">
                <img
                  src="/images/hero-3-cabinets-open.jpg"
                  alt="Kitchen cabinets swung open revealing colorful kettle, sandwich maker, mixer grinder, toaster, pressure cooker, and brass cutlery"
                  className="h-full w-full object-cover"
                />

                {/* Recipe sticky notes taped directly onto the open cream cabinet doors */}
                <div
                  ref={doorNotesRef}
                  aria-label="Recipe notes stuck to cabinet doors"
                  className="pointer-events-none absolute inset-0"
                >
                  {[
                    {
                      note: RECIPE_NOTES[0],
                      left: '10.6%',
                      top: '21.5%',
                      perspectiveTransform: 'perspective(540px) rotateY(32deg) rotateZ(-2.5deg)',
                      tapeRotate: '-6deg',
                    },
                    {
                      note: RECIPE_NOTES[1],
                      left: '10.6%',
                      top: '53.5%',
                      perspectiveTransform: 'perspective(540px) rotateY(32deg) rotateZ(2deg)',
                      tapeRotate: '5deg',
                    },
                    {
                      note: RECIPE_NOTES[2],
                      left: '89.2%',
                      top: '45%',
                      perspectiveTransform: 'perspective(540px) rotateY(-32deg) rotateZ(-2deg)',
                      tapeRotate: '-4deg',
                    },
                  ].map(({ note, left, top, perspectiveTransform, tapeRotate }) => {
                    const isAdded = addedTicket === note.number
                    return (
                      <div
                        key={`door-${note.number}`}
                        style={{ left, top }}
                        className="absolute w-[6.9%] min-w-[30px] max-w-[104px] -translate-x-1/2 -translate-y-1/2"
                      >
                        <button
                          type="button"
                          onClick={() => handleTicketClick(note)}
                          style={
                            {
                              '--note-transform': perspectiveTransform,
                            } as React.CSSProperties
                          }
                          aria-label={`Add ${note.title} recipe pair (${note.priceLabel})`}
                          className="recipe-ticket door-sticky-note group relative block w-full cursor-pointer px-[7%] pt-[12%] pb-[13%] text-left shadow-[0_6px_14px_rgba(22,33,62,0.22)] hover:z-40 focus-visible:z-40 focus-visible:outline-none"
                        >
                          {/* Translucent masking tape strip holding note to cabinet door */}
                          <span
                            aria-hidden="true"
                            style={{ transform: `translateX(-50%) rotate(${tapeRotate})` }}
                            className="pointer-events-none absolute -top-[4px] left-1/2 h-[6px] w-[48%] rounded-[1px] bg-[#efe1bb]/85 shadow-[0_1px_2px_rgba(22,33,62,0.16)] md:-top-[6px] md:h-[10px]"
                          />

                          {/* Compact mini-note look on narrow phones, full readable recipe card on md+ */}
                          <div className="space-y-1 md:hidden">
                            <span className="block h-[2px] w-full rounded bg-[#c54b35]/65" />
                            <span className="block h-[2px] w-[85%] rounded bg-[#1d2d4e]/55" />
                            <span className="block h-[2px] w-[65%] rounded bg-[#1d2d4e]/40" />
                            <span className="block h-[2px] w-[75%] rounded bg-[#8b3e1b]/60" />
                          </div>

                          <div className="hidden md:block">
                            <div className="flex items-center justify-between border-b border-dashed border-[#16213e]/18 pb-0.5 text-[7px] font-bold tracking-[0.03em] lg:text-[8px]">
                              <span className="text-[#4a5a78]">No.</span>
                              <span className="text-[#c54b35]">{note.number}</span>
                            </div>

                            <p className="font-hand mt-1 text-[11.5px] leading-[1.02] font-bold text-[#1d2d4e] lg:text-[13.5px]">
                              {note.title}
                            </p>

                            <div className="mt-1 space-y-0.5 font-hand text-[9px] leading-[1.05] text-[#354668] lg:text-[10.5px]">
                              {note.lines.map((line) => (
                                <p key={line}>{line}</p>
                              ))}
                            </div>

                            <div className="mt-1.5 flex items-center justify-between border-t border-dashed border-[#16213e]/16 pt-1 text-[7.5px] lg:text-[8.5px]">
                              <span className="font-bold text-[#16213e] group-hover:text-[#8b3e1b]">
                                {isAdded ? 'Added ✓' : 'Add pair'}
                              </span>
                              <span className="font-semibold text-[#4a5a78]">
                                {note.priceLabel}
                              </span>
                            </div>
                          </div>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Gentle readability scrim so bright studio photos stay vibrant */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(180deg, rgba(210,223,239,0.22) 0%, rgba(210,223,239,0.0) 45%, rgba(210,223,239,0.28) 100%)',
            }}
          />

          {/* ================================================================ */}
          {/* Pinned Recipe Sticky Notes Rail — DEAD-CENTER between cabinets!  */}
          {/* Arrives straight down from TOP at the exact same scroll beat     */}
          {/* as the right-side appliances!                                    */}
          {/* ================================================================ */}
          <div
            ref={ticketsRailRef}
            aria-label="Pinned recipe sticky notes"
            className="hidden md:block absolute top-[82px] left-1/2 -translate-x-1/2 z-30 will-change-transform"
          >
            <div className="mx-auto h-[6px] w-[280px] rounded-full bg-gradient-to-b from-[#f0f3f7] via-[#cbd2dc] to-[#98a2b3] shadow-[0_3px_8px_rgba(22,33,62,0.18)] sm:w-[378px]" />

            <div className="flex items-start justify-center gap-2 px-2 -mt-[1px] sm:gap-3.5">
              {RECIPE_NOTES.map((note, idx) => {
                const isAdded = addedTicket === note.number
                return (
                  <button
                    key={note.number}
                    type="button"
                    onClick={() => handleTicketClick(note)}
                    style={{
                      transform: `rotate(${note.rotation})`,
                      animationDelay: `${idx * 0.65}s`,
                    }}
                    className={[
                      'recipe-ticket ticket-sway group w-[96px] sm:w-[112px] cursor-pointer px-2 pt-2 pb-2.5 text-left transition-transform duration-200 hover:-translate-y-1 hover:z-10 sm:px-2.5 sm:pt-2.5 sm:pb-3',
                      idx === 2 ? 'hidden sm:block' : 'block',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between border-b border-dashed border-[#16213e]/18 pb-1 text-[9px] font-bold tracking-[0.04em]">
                      <span className="text-[#4a5a78]">Recipe</span>
                      <span className="text-[#c54b35]">{note.number}</span>
                    </div>

                    <p className="font-hand mt-1.5 text-[15.5px] sm:text-[17px] leading-[1.06] font-bold text-[#1d2d4e]">
                      {note.title}
                    </p>

                    <div className="mt-1.5 space-y-0.5 font-hand text-[12px] sm:text-[13px] leading-tight text-[#354668]">
                      {note.lines.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-dashed border-[#16213e]/16 pt-1.5">
                      <span className="whitespace-nowrap text-[8.5px] font-bold text-[#16213e] group-hover:text-[#8b3e1b] sm:text-[9.5px]">
                        {isAdded ? 'Added ✓' : 'Add pair'}
                      </span>
                      <span className="whitespace-nowrap text-[8.5px] font-semibold text-[#4a5a78] sm:text-[9px]">
                        {note.priceLabel}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ================================================================ */}
          {/* FRAME 1 Copy Overlay                                             */}
          {/* - Mobile: Black glass "75+ Years" quantifier above stove,        */}
          {/*   "Before everything, the flame." glides up beneath stove,       */}
          {/*   description box hidden, scroll hint kept.                      */}
          {/* - Desktop: Original centered headline & caption (untouched).     */}
          {/* ================================================================ */}
          <div
            ref={frame1CopyRef}
            className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-[1380px] flex-col justify-end px-5 pt-10 pb-[84px] sm:px-8 md:pt-24 md:pb-14 will-change-transform"
          >
            {/* Mobile-only "Before everything, the flame." pushed up above the stove with Osmo block-out reveal -> black fill with #E8A731 marigold outline */}
            <div
              ref={mobileFrame1HeadlineRef}
              style={{ opacity: 0 }}
              className="md:hidden absolute top-[14%] left-1/2 w-full max-w-[340px] -translate-x-1/2 -translate-y-1/2 px-3 text-center"
            >
              <h1
                className="font-editorial text-[clamp(2rem,7.6vw,2.75rem)] leading-[1.08] font-black tracking-[-0.025em] text-[#111111]"
                style={{
                  WebkitTextStroke: '1.6px #E8A731',
                  paintOrder: 'stroke fill',
                  textShadow: '0 4px 16px rgba(14, 32, 52, 0.22)',
                }}
              >
                {[0, 1].map((lineIdx) => (
                  <span key={lineIdx} className="block">
                    {FRAME1_BLOCKOUT_WORDS.map((word, idx) => {
                      if (word.line !== lineIdx) return null
                      return (
                        <span
                          key={`${word.text}-${idx}`}
                          className={[
                            'relative inline-block overflow-hidden align-top mr-[0.22em] last:mr-0 px-[2px]',
                            word.italic ? 'italic pr-[5px]' : '',
                          ].join(' ')}
                        >
                          <span
                            ref={(el) => {
                              mobileBlockWordTextRefs.current[idx] = el
                            }}
                            style={{ opacity: 0 }}
                            className="block"
                          >
                            {word.text}
                          </span>
                          <span
                            aria-hidden="true"
                            ref={(el) => {
                              mobileBlockWordCurtainRefs.current[idx] = el
                            }}
                            style={{
                              backgroundColor: '#E8A731',
                              transform: 'scaleY(0)',
                              transformOrigin: 'bottom center',
                            }}
                            className="pointer-events-none absolute inset-y-[5%] inset-x-0 rounded-[2px] will-change-transform"
                          />
                        </span>
                      )
                    })}
                  </span>
                ))}
              </h1>
            </div>

            {/* Mobile-only transparent frosted glass numeric quantifier with marigold (#E8A731) contour border & black serif text */}
            <div
              ref={mobileQuantifierRef}
              style={{ opacity: 0 }}
              className="md:hidden absolute top-[30.5%] left-1/2 -translate-x-1/2 -translate-y-1/2 will-change-transform"
            >
              <div
                className="flex flex-col items-center justify-center rounded-[20px] border-[1.8px] border-[#E8A731] bg-white/25 px-6 py-3 text-center backdrop-blur-md shadow-[0_0_0_1px_rgba(232,167,49,0.28),0_8px_32px_rgba(14,32,52,0.12)]"
                style={{ fontFamily: 'var(--font-quantifier)' }}
              >
                <span className="tabular-nums text-[2.25rem] font-semibold leading-none tracking-[-0.02em] text-[#111111]">
                  {legacyYears}+
                </span>
                <span className="mt-1 whitespace-nowrap text-[0.9rem] font-medium leading-snug tracking-[0.01em] text-[#1a1a1a]/92">
                  Years of Service and Legacy
                </span>
              </div>
            </div>

            {/* Desktop-only original headline (completely untouched) */}
            <div className="hidden md:block absolute top-[44%] left-1/2 w-full max-w-[1280px] -translate-x-1/2 -translate-y-1/2 px-8 text-center">
              <h1
                className="font-editorial text-[clamp(2.25rem,4.3vw,4.35rem)] leading-[0.98] font-black tracking-[-0.03em] text-[#8b3e1b]"
                style={{ textShadow: '0 6px 24px rgba(226, 235, 247, 0.92)' }}
              >
                Before everything,{' '}
                <span className="italic whitespace-nowrap">the flame.</span>
              </h1>
            </div>

            {/* Stovetop description box: hidden on mobile, kept on desktop */}
            <div className="hidden md:flex mx-0 flex-col items-end self-end text-right max-w-xs">
              <p className="rounded-xl bg-[#e6eef8]/84 px-3.5 py-2 text-[13.5px] font-medium leading-snug text-[#16213e] backdrop-blur-sm">
                Three forged brass burners meet toughened obsidian glass—instant heat, crisp control.
              </p>
            </div>
          </div>

          {/* Mobile-only Frame 2 typewriter line retired in favor of new Frame 2 butter-yellow scene */}
          <div
            ref={mobileFrame2WordsWrapRef}
            style={{ opacity: 0, display: 'none' }}
            aria-hidden="true"
            className="pointer-events-none hidden"
          >
            <p
              className="font-editorial text-[clamp(1.38rem,5.4vw,1.75rem)] font-bold leading-[1.2] tracking-[-0.02em] text-[#8b3e1b]"
              style={{ textShadow: '0 4px 18px rgba(226, 235, 247, 0.92)' }}
            >
              {FRAME2_TYPEWRITER_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  ref={(el) => {
                    mobileFrame2WordRefs.current[idx] = el
                  }}
                  className="inline-block mr-[0.26em] last:mr-0 will-change-[opacity,transform,filter]"
                >
                  {word}
                </span>
              ))}
            </p>
          </div>

          {/* Frame 1 gentle scroll prompt */}
          <div
            ref={frame1HintRef}
            className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex whitespace-nowrap items-center gap-2 rounded-full border border-[#16213e]/12 bg-[#edf3fb]/88 px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.11em] text-[#16213e] backdrop-blur-md shadow-sm md:bottom-6 md:px-3.5 md:text-[11px]"
          >
            <span>Scroll to build</span>
            <ArrowDown className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#8b3e1b]" />
          </div>

          {/* Mobile-only Osmo 12-slat horizontal shutter transition (Frame 1 -> Frame 2) */}
          <div
            ref={mobileShutterWrapRef}
            aria-hidden="true"
            className="pointer-events-none md:hidden absolute inset-0 z-[26] flex flex-col overflow-hidden"
          >
            {Array.from({ length: SHUTTER_SLAT_COUNT }).map((_, i) => (
              <div
                key={`shutter-${i}`}
                ref={(el) => {
                  mobileShutterSlatRefs.current[i] = el
                }}
                className="flex-1 will-change-transform"
                style={{
                  backgroundColor: '#c4bdb0',
                  boxShadow: 'inset 0 -1px 0 rgba(70, 62, 48, 0.14)',
                  transform: 'scaleY(0)',
                  transformOrigin: 'bottom center',
                }}
              />
            ))}
          </div>

          {/* ================================================================ */}
          {/* FRAME 3 Copy Overlay (DESKTOP >=768px only — removed on mobile)  */}
          {/* ================================================================ */}
          <div className="hidden md:flex pointer-events-none absolute inset-0 z-20 mx-auto max-w-[1380px] flex-col justify-end px-8 pt-22 pb-12">
            <div
              ref={frame3CopyRef}
              className="flex justify-center text-center will-change-transform md:mb-auto md:mt-auto md:pt-32"
            >
              <h1
                className="font-editorial max-w-4xl text-[clamp(2.25rem,7.2vw,5.8rem)] leading-[0.94] font-black tracking-[-0.03em] text-[#8b3e1b]"
                style={{
                  textShadow:
                    '0 6px 28px rgba(238, 244, 252, 0.96), 0 0 18px rgba(238, 244, 252, 0.85)',
                }}
              >
                Gaslight your
                <br />
                <span className="italic">indecisions</span> away.
              </h1>
            </div>

            <div
              ref={frame3SubRef}
              className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left will-change-transform"
            >
              <p className="max-w-sm rounded-xl bg-[#e6eef8]/88 px-3.5 py-2 text-[12.5px] font-medium text-[#16213e] backdrop-blur-sm md:text-[13px]">
                Kettle, sandwich maker, mixer grinder, toaster, cooker &amp; gold cutlery—ready to show off.
              </p>
              <button
                type="button"
                onClick={onShopClick}
                className="btn-butter pointer-events-auto inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2.5 text-[13px] font-bold"
              >
                <span>Shop all six</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Right-side clickable vertical 3-step stack indicator (desktop only so mobile frame stays clean) */}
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
              className="h-full origin-left bg-[#8b3e1b]/85"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      </section>
    )
  }
)
