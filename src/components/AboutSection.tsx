import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Exact colors sampled from about us reference.mp4 (Casa Momo):
 * - Dark phase background:  #0f1103
 * - Dark phase headline:    #ffffea
 * - Dark phase micro-label: #838673
 * - Cream phase background: #feeeca
 * - Cream phase ink:        #040400
 */
const ABOUT_DARK_BG = '#0f1103'
const ABOUT_CREAM_BG = '#feeeca'
const ABOUT_DARK_INK = '#ffffea'
const ABOUT_CREAM_INK = '#040400'
const ABOUT_DARK_MUTED = '#838673'
const ABOUT_CREAM_MUTED = '#66614d'

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const revealTrackRef = useRef<HTMLDivElement>(null)
  const archFrameRef = useRef<HTMLDivElement>(null)
  const archImgRef = useRef<HTMLImageElement>(null)
  const badgesRef = useRef<HTMLDivElement>(null)
  const headlineRef = useRef<HTMLHeadingElement>(null)
  const part1RowRef = useRef<HTMLDivElement>(null)
  const photoWrapRef = useRef<HTMLDivElement>(null)
  const mainRowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const revealTrack = revealTrackRef.current
    const archFrame = archFrameRef.current
    const archImg = archImgRef.current
    const badges = badgesRef.current
    if (!section || !revealTrack || !archFrame || !archImg) return

    const ctx = gsap.context(() => {
      // Gentle editorial entrance reveals for upper dark phase blocks
      const revealEls = [
        headlineRef.current,
        part1RowRef.current,
        photoWrapRef.current,
        mainRowRef.current,
      ].filter(Boolean)

      revealEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        )
      })

      // Exact Casa Momo color transition + arch-to-full-bleed expansion scrubbed by scroll
      const setResponsiveArch = (progress: number) => {
        const isMobile = window.innerWidth < 768
        // Color interpolation: transitions #0f1103 -> #feeeca early (0.04..0.34),
        // matching frame_07 -> frame_08 -> frame_09 in about us reference.mp4
        const colorP = clamp01((progress - 0.04) / 0.30)
        const bgColor = mixHex(ABOUT_DARK_BG, ABOUT_CREAM_BG, smoothstep(colorP))
        const inkColor = mixHex(ABOUT_DARK_INK, ABOUT_CREAM_INK, smoothstep(colorP))
        const mutedColor = mixHex(ABOUT_DARK_MUTED, ABOUT_CREAM_MUTED, smoothstep(colorP))

        section.style.backgroundColor = bgColor
        section.style.color = inkColor
        section.style.setProperty('--about-muted', mutedColor)
        section.style.setProperty('--about-ink', inkColor)
        section.style.setProperty('--about-bg', bgColor)

        // Update nav theme marker dynamically for the fixed Navbar
        section.dataset.navTheme = colorP > 0.48 ? 'cream' : 'dark'

        // Arch-to-full-bleed geometry expansion (0.14..0.82)
        const expandP = smoothstep(clamp01((progress - 0.14) / 0.68))

        const startW = isMobile ? 92 : 58
        const endW = 100
        const w = startW + (endW - startW) * expandP

        const startH = isMobile ? 52 : 74
        const endH = isMobile ? 76 : 100
        const h = startH + (endH - startH) * expandP

        const startTopRadius = isMobile ? 72 : 185
        const radius = Math.max(0, startTopRadius * (1 - expandP))

        // Lift card slightly from bottom during entry before locking full-viewport
        const translateY = (1 - smoothstep(clamp01(progress / 0.22))) * 6

        archFrame.style.width = `${w}%`
        archFrame.style.height = `${h}svh`
        archFrame.style.borderTopLeftRadius = `${radius}px`
        archFrame.style.borderTopRightRadius = `${radius}px`
        archFrame.style.borderBottomLeftRadius = '0px'
        archFrame.style.borderBottomRightRadius = '0px'
        archFrame.style.transform = `translate3d(0, ${translateY}vh, 0)`

        // Subtle inner photographic scale parallax; clears about-image-2.png's torn paper
        // borders (~8.6% top/bottom, ~6% sides) cleanly on both mobile and desktop.
        const imgScale = (isMobile ? 1.24 : 1.28) - (isMobile ? 0.04 : 0.05) * expandP
        archImg.style.transform = `scale(${imgScale})`

        // Fade in bottom-right pill tags near full-bleed (matching Loft N°3 / Living Room in reference)
        if (badges) {
          const badgeP = clamp01((progress - 0.66) / 0.18)
          badges.style.opacity = String(badgeP)
          badges.style.transform = `translate3d(0, ${(1 - badgeP) * 14}px, 0)`
        }
      }

      // Initialize start state immediately
      setResponsiveArch(0)

      ScrollTrigger.create({
        trigger: revealTrack,
        start: 'top 65%',
        end: 'bottom bottom',
        scrub: 0.55,
        onUpdate: (self) => {
          setResponsiveArch(self.progress)
        },
        onRefresh: (self) => {
          setResponsiveArch(self.progress)
        },
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      id="about"
      ref={sectionRef}
      data-nav-theme="dark"
      aria-label="About Bombay Gaslight"
      className="relative w-full"
      style={{
        backgroundColor: ABOUT_DARK_BG,
        color: ABOUT_DARK_INK,
        ['--about-muted' as string]: ABOUT_DARK_MUTED,
        ['--about-ink' as string]: ABOUT_DARK_INK,
        ['--about-bg' as string]: ABOUT_DARK_BG,
      }}
    >
      {/* Upper Editorial Storytelling — Exact Casa Momo asymmetric rhythm */}
      <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8 sm:pt-32 sm:pb-28 lg:px-14 lg:pt-36">
        {/* Giant clean left-aligned "About" headline */}
        <h2
          ref={headlineRef}
          className="font-sans text-[clamp(3.2rem,8vw,6.8rem)] font-normal leading-[0.95] tracking-[-0.035em]"
          style={{ color: 'var(--about-ink)' }}
        >
          About
        </h2>

        {/* Row 1: Micro-label (left) + Part 1 copy (right) */}
        <div
          ref={part1RowRef}
          className="mt-16 grid grid-cols-1 gap-6 sm:mt-24 md:grid-cols-12 md:gap-8 lg:mt-28"
        >
          <div className="md:col-span-5">
            <p
              className="text-[12px] font-medium tracking-[0.04em]"
              style={{ color: 'var(--about-muted)' }}
            >
              Our Philosophy
            </p>
          </div>

          <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-7">
            <p
              className="text-[1.08rem] leading-[1.6] font-normal tracking-[-0.005em] sm:text-[1.22rem] lg:text-[1.28rem]"
              style={{ color: 'var(--about-ink)' }}
            >
              A trusted name in Visakhapatnam’s kitchens, Bombay Gaslight brings together
              timeless durability and modern culinary ease. From precision gas stoves and
              sturdy pressure cookers to everyday utensils and reliable home appliances, we
              equip your home with essentials built to perform—meal after meal, year after
              year.
            </p>
          </div>
        </div>

        {/* Supporting Editorial Image aligned inside the right column (matching Casa Momo) */}
        <div
          ref={photoWrapRef}
          className="mt-20 grid grid-cols-1 sm:mt-28 md:grid-cols-12 md:gap-8 lg:mt-36"
        >
          <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-7">
            <div className="overflow-hidden rounded-[6px] bg-[#1a1c0b] shadow-[0_24px_60px_rgba(0,0,0,0.38)]">
              <img
                src="/images/about-image-1.jpg"
                alt="Inside Bombay Gaslight Stores showcasing stacked stainless-steel cookware, utensils, and kitchen essentials"
                className="aspect-[3/2] w-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Micro-label (left) + Main Paragraph (right) */}
        <div
          ref={mainRowRef}
          className="mt-24 grid grid-cols-1 gap-6 sm:mt-32 md:grid-cols-12 md:gap-8 lg:mt-40"
        >
          <div className="md:col-span-5">
            <p
              className="text-[12px] font-medium tracking-[0.04em]"
              style={{ color: 'var(--about-muted)' }}
            >
              Visakhapatnam · Est. 1945
            </p>
          </div>

          <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-7">
            <p
              className="text-[1.08rem] leading-[1.6] font-normal tracking-[-0.005em] sm:text-[1.22rem] lg:text-[1.28rem]"
              style={{ color: 'var(--about-ink)' }}
            >
              Cooking isn’t just a daily routine—it’s the quiet heartbeat of every home. At
              Bombay Gaslight, we have built our reputation in Vizag by offering kitchenware
              and home appliances that combine honest craftsmanship with dependable safety.
              Whether you are setting up a brand-new kitchen, upgrading your cooktop, or
              searching for sturdy cookware that stands the test of time, our curated
              collection takes the guesswork out of buying right.
            </p>
          </div>
        </div>
      </div>

      {/* Scroll-Driven Color Shift (#0f1103 -> #feeeca) + Arch-to-Full-Bleed about-image-2.png */}
      <div
        ref={revealTrackRef}
        className="relative w-full h-[185vh] md:h-[210vh]"
      >
        <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden md:items-end">
          <div
            ref={archFrameRef}
            className="relative overflow-hidden shadow-[0_28px_80px_rgba(15,17,3,0.18)] will-change-[width,height,border-radius,transform]"
            style={{
              width: '58%',
              height: '74svh',
              borderTopLeftRadius: '185px',
              borderTopRightRadius: '185px',
            }}
          >
            <img
              ref={archImgRef}
              src="/images/about-image-2.png"
              alt="Bombay Gaslight Stores flagship storefront in Visakhapatnam"
              loading="eager"
              decoding="async"
              className="block h-full w-full object-cover object-[center_51%] will-change-transform"
              style={{ transform: 'scale(1.28)' }}
            />

            {/* Subtle bottom vignette so pill tags always read razor-sharp */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0f1103]/45 via-[#0f1103]/12 to-transparent"
            />

            {/* Bottom-right pill tags matching Casa Momo's "Loft N°3" / "Living Room" tags */}
            <div
              ref={badgesRef}
              style={{ opacity: 0 }}
              className="pointer-events-none absolute right-5 bottom-5 flex items-center gap-2 sm:right-9 sm:bottom-8"
            >
              <span className="rounded-[4px] bg-[#0f1103] px-3 py-1.5 text-[11px] font-medium tracking-[0.03em] text-[#feeeca] sm:text-[12px]">
                Bombay Gaslight
              </span>
              <span className="rounded-[4px] bg-[#0f1103] px-3 py-1.5 text-[11px] font-medium tracking-[0.03em] text-[#feeeca] sm:text-[12px]">
                Visakhapatnam
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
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
