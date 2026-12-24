import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Exact hex colors sampled from casamomo-df113e.mp4:
 * - Initial entry rust:   #944421
 * - Settled terracotta:   #b3653e
 * - Marquee wordmark:     #ffedc5
 * - Primary link cream:   #fff1c6
 * - Contact cream:        #ffeec4
 * - Pill/legal muted:     #ffcca6
 */
const FOOTER_BG_START = '#944421'
const FOOTER_BG_END = '#b3653e'

interface FooterProps {
  onHomeClick: () => void
  onJumpToShop: () => void
  onJumpToRecipes: () => void
  onJumpToAbout: () => void
}

function RollLink({
  label,
  onClick,
  href,
}: {
  label: string
  onClick?: () => void
  href?: string
}) {
  const content = (
    <span className="footer-roll-inner">
      <span>{label}</span>
      <span aria-hidden="true">{label}</span>
    </span>
  )

  const cls =
    'footer-roll-link cursor-pointer text-left text-[clamp(1.35rem,2vw,1.95rem)] font-normal tracking-[-0.015em] text-[#fff1c6] transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ffedc5]/60 rounded-sm'

  if (href) {
    return (
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel={href.startsWith('http') ? 'noreferrer' : undefined}
        className={cls}
      >
        {content}
      </a>
    )
  }

  return (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  )
}

function SectionBadge({ num, label }: { num: string; label: string }) {
  return (
    <div className="mb-5 flex items-center gap-1.5">
      <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#ffedc5]/14 px-1.5 text-[11px] font-medium text-[#ffedc5]/85">
        {num}
      </span>
      <span className="inline-flex h-[22px] items-center rounded-full bg-[#ffedc5]/14 px-2.5 text-[11px] font-medium tracking-[0.01em] text-[#ffedc5]/85">
        {label}
      </span>
    </div>
  )
}

export function Footer({
  onHomeClick,
  onJumpToShop,
  onJumpToRecipes,
  onJumpToAbout,
}: FooterProps) {
  const footerRef = useRef<HTMLElement>(null)
  const columnsRef = useRef<HTMLDivElement>(null)
  const marqueeWrapRef = useRef<HTMLDivElement>(null)
  const legalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const footer = footerRef.current
    const columns = columnsRef.current
    const marqueeWrap = marqueeWrapRef.current
    const legal = legalRef.current
    if (!footer || !columns) return

    const ctx = gsap.context(() => {
      // Exact scroll-scrubbed shift matching frame_00 (#944421) -> frame_02 (#a55532) -> frame_04 (#b3653e)
      gsap.fromTo(
        footer,
        { backgroundColor: FOOTER_BG_START },
        {
          backgroundColor: FOOTER_BG_END,
          ease: 'none',
          scrollTrigger: {
            trigger: footer,
            start: 'top bottom',
            end: 'top 25%',
            scrub: 0.45,
          },
        }
      )

      // Gentle opacity reveal on the 3 nav columns (matching dim -> crisp cream in snippet)
      gsap.fromTo(
        columns,
        { opacity: 0.2, y: 18 },
        {
          opacity: 1,
          y: 0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: footer,
            start: 'top 92%',
            end: 'top 38%',
            scrub: 0.45,
          },
        }
      )

      if (marqueeWrap) {
        gsap.fromTo(
          marqueeWrap,
          { opacity: 0.45, y: 20 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: footer,
              start: 'top 80%',
              end: 'top 28%',
              scrub: 0.45,
            },
          }
        )
      }

      if (legal) {
        gsap.fromTo(
          legal,
          { opacity: 0.35 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: footer,
              start: 'top 55%',
              end: 'top 20%',
              scrub: 0.45,
            },
          }
        )
      }
    }, footer)

    return () => ctx.revert()
  }, [])

  const marqueeItems = ['BOMBAY GASLIGHT', 'BOMBAY GASLIGHT']

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      data-nav-theme="terracotta"
      aria-label="Bombay Gaslight footer"
      className="relative flex min-h-[82vh] sm:min-h-[92vh] w-full flex-col justify-between overflow-hidden bg-[#944421] text-[#ffedc5]"
    >
      {/* Top 3-column navigation grid matching casamomo-df113e.mp4 exact layout */}
      <div
        ref={columnsRef}
        className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-12 px-6 pt-28 pb-12 sm:grid-cols-12 sm:px-9 sm:pt-36 md:gap-8 lg:px-12 lg:pt-44"
      >
        {/* Column 1: 1 Menu */}
        <div className="sm:col-span-4 lg:col-span-3">
          <SectionBadge num="1" label="Menu" />
          <div className="flex flex-col items-start gap-1">
            <RollLink label="The build" onClick={onHomeClick} />
            <RollLink label="Appliances" onClick={onJumpToShop} />
            <RollLink label="Recipes" onClick={onJumpToRecipes} />
            <RollLink label="About" onClick={onJumpToAbout} />
          </div>
        </div>

        {/* Column 2: 2 Socials */}
        <div className="sm:col-span-4 lg:col-span-4">
          <SectionBadge num="2" label="Socials" />
          <div className="flex flex-col items-start gap-1">
            <RollLink label="Instagram" href="https://www.instagram.com/bglstoresvizag/" />
            <RollLink label="LinkedIn" href="https://www.linkedin.com/in/nasser-saleh-a97b311b7/" />
          </div>
        </div>

        {/* Column 3: 3 Contact (right-aligned on desktop matching snippet) */}
        <div className="sm:col-span-4 sm:flex sm:flex-col sm:items-end sm:text-right lg:col-span-5">
          <SectionBadge num="3" label="Contact" />
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <RollLink
              label="it@bglstores.com"
              href="mailto:it@bglstores.com"
            />
            <RollLink label="+91 91542 19753" href="tel:+919154219753" />
            <RollLink label="+91 98661 22953" href="tel:+919866122953" />
          </div>
        </div>
      </div>

      {/* Giant horizontal scrolling incised-serif wordmark matching CASA MOMO in snippet */}
      <div
        ref={marqueeWrapRef}
        aria-hidden="true"
        className="relative w-full overflow-hidden py-4 sm:py-6 select-none"
      >
        <div className="footer-marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {marqueeItems.map((text, idx) => (
                <span
                  key={`${dup}-${idx}`}
                  className="font-marquee mr-[0.42em] whitespace-nowrap text-[clamp(5.2rem,18vw,20rem)] font-normal leading-[0.88] tracking-[-0.02em] text-[#ffedc5]"
                >
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom fine legal row matching casamomo-df113e.mp4 */}
      <div
        ref={legalRef}
        className="mx-auto flex w-full max-w-[1440px] flex-col items-start justify-between gap-4 px-6 pt-4 pb-6 text-[11.5px] font-normal tracking-[0.005em] text-[#ffedc5]/78 sm:flex-row sm:items-center sm:px-9 sm:pb-7 lg:px-12"
      >
        <p>©2026 Bombay Gaslight</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-9">
          <span>Est. 1945</span>
          <span>Visakhapatnam</span>
          <span>Open Mon–Sun, 10–8</span>
        </div>
      </div>
    </footer>
  )
}
