import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import gsap from 'gsap'
import { ShoppingBag } from 'lucide-react'

interface NavbarProps {
  cartCount: number
  onOpenCart: () => void
  onHomeClick: () => void
  onJumpToShop: () => void
  onBulkCorporateClick: () => void
  onWeddingGiftingClick: () => void
  onJumpToAbout: () => void
  onJumpToContact: () => void
}

interface NavItem {
  id: string
  lines: string[]
  ariaLabel: string
  image: string
  imageAlt: string
  imageScale?: number
  href?: string
  action: () => void
}

/**
 * Exact Monument palette remapped from orange & white -> burgundy & cream:
 * - Rail (deeper burgundy, like Monument's darker red-orange left rail)
 * - Panel (rich heritage Cabernet burgundy, matching Preloader.tsx #741c32)
 * - Contour lines (subtle darker burgundy inside the drawer panel)
 * - Cream ink (warm Monument cream matching Preloader.tsx #f4ede0)
 * - Ink highlight on hover (crisp bright ivory for high contrast on burgundy)
 */
const COLORS = {
  rail: '#520F1D',
  panel: '#741C32',
  contour: '#581223',
  cream: '#F4EDE0',
  ivory: '#FFFDF7',
  gutter: '#160408',
}

/**
 * Monument chunky flat-head geometric right arrow matching the hover indicator
 * in monument-a87acc.mp4 (thick rectangular stem + bold 45-degree wings).
 */
function MonumentArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 20H37.5L23.5 6.5L32.5 0L61.5 28L32.5 56L23.5 49.5L37.5 36H2V20Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * Subtle vertical chevron contour lines matching the topographic stripe field
 * inside Monument's open menu panel. Gently warps away from the pointer position.
 */
function ContourLines({
  pointer,
}: {
  pointer: { x: number; y: number; active: boolean }
}) {
  const paths = useMemo(() => {
    const count = 16
    const width = 760
    const height = 1000
    const rows = 14
    const result: string[] = []

    for (let i = 0; i < count; i++) {
      const baseX = (i / (count - 1)) * (width + 80) - 40
      const pts: string[] = []
      for (let r = 0; r <= rows; r++) {
        const t = r / rows
        const y = t * height
        // Signature gentle '<' chevron bend peaking slightly above midpoint
        const chevronOffset = Math.abs(t - 0.48) * 145
        let x = baseX + chevronOffset - 45

        if (pointer.active) {
          const px = pointer.x * width
          const py = pointer.y * height
          const dx = x - px
          const dy = y - py
          const dist = Math.hypot(dx, dy)
          const radius = 260
          if (dist < radius) {
            const strength = Math.pow(1 - dist / radius, 2)
            // Subtle topographic deflection around the cursor
            const push = (dx >= 0 ? 1 : -1) * strength * 42
            x += push
          }
        }

        pts.push(`${r === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
      }
      result.push(pts.join(' '))
    }

    return result
  }, [pointer])

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 760 1000"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={COLORS.contour}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

export function Navbar({
  cartCount,
  onOpenCart,
  onHomeClick,
  onJumpToShop,
  onBulkCorporateClick,
  onWeddingGiftingClick,
  onJumpToAbout,
  onJumpToContact,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isRendered, setIsRendered] = useState(false)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [activeImageId, setActiveImageId] = useState<string>('shop')
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5, active: false })
  const [cartPulse, setCartPulse] = useState(false)
  const prevCartCountRef = useRef(cartCount)

  const overlayRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const leftPanelRef = useRef<HTMLDivElement>(null)
  const rightPanelRef = useRef<HTMLDivElement>(null)
  const linkInnerRefs = useRef<(HTMLSpanElement | null)[]>([])
  const barTopRef = useRef<HTMLSpanElement>(null)
  const barBotRef = useRef<HTMLSpanElement>(null)
  const iconWrapRef = useRef<HTMLSpanElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)

  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: 'shop',
        lines: ['SHOP'],
        ariaLabel: 'Shop',
        image: '/images/hero-4-full-spread.jpg',
        imageAlt: 'Bombay Gaslight kitchen appliance spread',
        action: onJumpToShop,
      },
      {
        id: 'bulk-corporate',
        lines: ['BULK / CORPORATE'],
        ariaLabel: 'Bulk and Corporate',
        image: '/images/desktop-f2-amalfi-full.jpg',
        imageAlt: 'Curated group of premium kitchen appliances including stove, toaster oven, sandwich maker, kettle, blender, and cookware',
        href: 'https://airtable.com/appIRu3Ib0Vh2uXYD/shrOCGXINTnWVdud1',
        action: onBulkCorporateClick,
      },
      {
        id: 'wedding-gifting',
        lines: ['WEDDING /', 'FESTIVE GIFTING'],
        ariaLabel: 'Wedding and Festive Gifting',
        image: '/images/prod-cutlery.jpg',
        imageAlt: 'Brushed gold cutlery and stoneware crock gift set',
        action: onWeddingGiftingClick,
      },
      {
        id: 'about',
        lines: ['ABOUT'],
        ariaLabel: 'About',
        image: '/images/about-image-2.png',
        imageAlt: 'Heritage storefront of Bombay Gaslight Stores',
        imageScale: 1.24,
        action: onJumpToAbout,
      },
      {
        id: 'contact',
        lines: ['CONTACT'],
        ariaLabel: 'Contact',
        image: '/images/prod-kettle.jpg',
        imageAlt: 'Butter-yellow gooseneck electric kettle',
        action: onJumpToContact,
      },
    ],
    [
      onJumpToShop,
      onBulkCorporateClick,
      onWeddingGiftingClick,
      onJumpToAbout,
      onJumpToContact,
    ]
  )

  const animateOpen = useCallback(() => {
    const scrim = scrimRef.current
    const leftPanel = leftPanelRef.current
    const rightPanel = rightPanelRef.current
    const inners = linkInnerRefs.current.filter(Boolean) as HTMLSpanElement[]
    const barTop = barTopRef.current
    const barBot = barBotRef.current
    const iconWrap = iconWrapRef.current
    if (!scrim || !leftPanel || !rightPanel || !barTop || !barBot || !iconWrap) return

    tlRef.current?.kill()
    const isDesktop = window.innerWidth >= 768

    // Initial closed states matching frames 00:00.500 -> 00:00.600
    gsap.set(scrim, {
      opacity: 0,
      clipPath: isDesktop
        ? 'polygon(0% 0%, 0% 0%, 0% 48%, 0% 100%, 0% 100%)'
        : 'polygon(0% 0%, 100% 0%, 100% 0%, 50% 0%, 0% 0%)',
    })
    gsap.set(leftPanel, {
      clipPath: isDesktop
        ? 'polygon(0% 0%, 0% 0%, 0% 48%, 0% 100%, 0% 100%)'
        : 'polygon(0% 0%, 100% 0%, 100% 0%, 50% 0%, 0% 0%)',
    })
    gsap.set(rightPanel, {
      clipPath: 'polygon(100% 0%, 100% 0%, 100% 48%, 100% 100%, 100% 100%)',
      opacity: 0.9,
    })
    gsap.set(inners, { yPercent: 112 })

    const tl = gsap.timeline()

    // 1. Hamburger '=' -> compact diagonal slash -> thick bold '×'
    tl.to(
      barTop,
      { y: 4.5, scaleX: 0.85, duration: 0.12, ease: 'power2.in' },
      0
    )
      .to(
        barBot,
        { y: -4.5, scaleX: 0.85, duration: 0.12, ease: 'power2.in' },
        0
      )
      .to(
        iconWrap,
        { rotation: 90, duration: 0.34, ease: 'back.out(1.6)' },
        0.08
      )
      .to(
        barTop,
        { rotation: 45, scaleX: 1.04, duration: 0.24, ease: 'power3.out' },
        0.12
      )
      .to(
        barBot,
        { rotation: -45, scaleX: 1.04, duration: 0.24, ease: 'power3.out' },
        0.12
      )

    // 2. Dark chevron scrim wipes ahead of the burgundy drawer
    tl.to(
      scrim,
      {
        opacity: 1,
        clipPath: isDesktop
          ? 'polygon(0% 0%, 100% 0%, 100% 50%, 100% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 100%, 0% 100%)',
        duration: 0.42,
        ease: 'power3.inOut',
      },
      0.04
    )

    // 3. Burgundy menu panel sweeps out with angled Monument canyon edge
    tl.to(
      leftPanel,
      {
        clipPath: isDesktop
          ? 'polygon(0% 0%, 34% 0%, 24% 48%, 14% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 42%, 50% 58%, 0% 42%)',
        duration: 0.24,
        ease: 'power2.in',
      },
      0.08
    ).to(
      leftPanel,
      {
        clipPath: isDesktop
          ? 'polygon(0% 0%, 53.2% 0%, 51.4% 48%, 48.6% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 100%, 0% 100%)',
        duration: 0.32,
        ease: 'power3.out',
      },
      0.32
    )

    // 4. Right showcase photo sweeps open in exact parallel angled chevron frame (desktop only)
    if (isDesktop) {
      tl.to(
        rightPanel,
        {
          clipPath: 'polygon(54.8% 0%, 99.4% 0%, 97.6% 48%, 94.8% 100%, 50.2% 100%)',
          opacity: 1,
          duration: 0.46,
          ease: 'power3.out',
        },
        0.20
      )
    }

    // 5. Staggered vertical mask slot-reveal for menu links (exact frames 1.1s -> 1.4s)
    tl.to(
      inners,
      {
        yPercent: 0,
        duration: 0.42,
        stagger: 0.055,
        ease: 'power4.out',
      },
      0.42
    )

    tlRef.current = tl
  }, [])

  const animateClose = useCallback((afterClose?: () => void) => {
    const scrim = scrimRef.current
    const leftPanel = leftPanelRef.current
    const rightPanel = rightPanelRef.current
    const inners = linkInnerRefs.current.filter(Boolean) as HTMLSpanElement[]
    const barTop = barTopRef.current
    const barBot = barBotRef.current
    const iconWrap = iconWrapRef.current
    if (!scrim || !leftPanel || !rightPanel || !barTop || !barBot || !iconWrap) {
      setIsRendered(false)
      setMenuOpen(false)
      afterClose?.()
      return
    }

    tlRef.current?.kill()
    setHoveredId(null)
    const isDesktop = window.innerWidth >= 768

    const tl = gsap.timeline({
      onComplete: () => {
        setIsRendered(false)
        setMenuOpen(false)
        setPointer({ x: 0.5, y: 0.5, active: false })
        afterClose?.()
      },
    })

    // 1. Links drop cleanly back down behind masks (reverse stagger)
    tl.to(
      inners,
      {
        yPercent: 112,
        duration: 0.28,
        stagger: { each: 0.035, from: 'end' },
        ease: 'power3.in',
      },
      0
    )

    // 2. '×' compresses & rotates back into crisp horizontal '='
    tl.to(
      iconWrap,
      { rotation: 0, duration: 0.34, ease: 'power3.inOut' },
      0.04
    )
      .to(
        barTop,
        { rotation: 0, scaleX: 0.65, duration: 0.16, ease: 'power2.in' },
        0.04
      )
      .to(
        barBot,
        { rotation: 0, scaleX: 0.65, duration: 0.16, ease: 'power2.in' },
        0.04
      )
      .to(
        barTop,
        { y: 0, scaleX: 1, duration: 0.2, ease: 'power3.out' },
        0.2
      )
      .to(
        barBot,
        { y: 0, scaleX: 1, duration: 0.2, ease: 'power3.out' },
        0.2
      )

    // 3. Right photo panel closes via angled chevron wipe (desktop)
    if (isDesktop) {
      tl.to(
        rightPanel,
        {
          clipPath: 'polygon(100% 0%, 100% 0%, 100% 52%, 100% 100%, 100% 100%)',
          duration: 0.38,
          ease: 'power3.in',
        },
        0.16
      )
    }

    // 4. Left/top burgundy panel slices back cleanly toward the bar
    tl.to(
      leftPanel,
      {
        clipPath: isDesktop
          ? 'polygon(0% 0%, 34% 0%, 24% 48%, 14% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 38%, 50% 54%, 0% 38%)',
        duration: 0.22,
        ease: 'power2.in',
      },
      0.16
    ).to(
      leftPanel,
      {
        clipPath: isDesktop
          ? 'polygon(0% 0%, 0% 0%, 0% 48%, 0% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 0%, 50% 0%, 0% 0%)',
        duration: 0.26,
        ease: 'power3.out',
      },
      0.36
    )

    // 5. Dark scrim fades & retracts cleanly
    tl.to(
      scrim,
      {
        opacity: 0,
        clipPath: isDesktop
          ? 'polygon(0% 0%, 0% 0%, 0% 50%, 0% 100%, 0% 100%)'
          : 'polygon(0% 0%, 100% 0%, 100% 0%, 50% 0%, 0% 0%)',
        duration: 0.4,
        ease: 'power3.inOut',
      },
      0.24
    )

    tlRef.current = tl
  }, [])

  const openMenu = useCallback(() => {
    setMenuOpen(true)
    setIsRendered(true)
  }, [])

  const toggleMenu = useCallback(() => {
    if (menuOpen) {
      animateClose()
    } else {
      openMenu()
    }
  }, [menuOpen, animateClose, openMenu])

  // Trigger open timeline right after overlay mounts
  useEffect(() => {
    if (isRendered && menuOpen) {
      const id = requestAnimationFrame(() => animateOpen())
      return () => cancelAnimationFrame(id)
    }
  }, [isRendered, menuOpen, animateOpen])

  // Lock body scroll while menu overlay is rendered
  useEffect(() => {
    if (!isRendered) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isRendered])

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        animateClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen, animateClose])

  // Clean up GSAP timeline on unmount
  useEffect(() => {
    return () => {
      tlRef.current?.kill()
    }
  }, [])

  // Pop animation whenever cart count increases
  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartPulse(true)
      const id = window.setTimeout(() => setCartPulse(false), 380)
      prevCartCountRef.current = cartCount
      return () => window.clearTimeout(id)
    }
    prevCartCountRef.current = cartCount
  }, [cartCount])

  const handleCartClick = () => {
    if (menuOpen) {
      animateClose(() => {
        onOpenCart()
      })
    } else {
      onOpenCart()
    }
  }

  const handleItemClick = (item: NavItem) => {
    animateClose(() => {
      item.action()
    })
  }

  const handleHome = () => {
    if (menuOpen) {
      animateClose(() => {
        onHomeClick()
      })
    } else {
      onHomeClick()
    }
  }

  const handlePanelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const isDesktop = window.innerWidth >= 768
    const panelWidth = isDesktop ? rect.width * 0.54 : rect.width
    setPointer({
      x: (e.clientX - rect.left) / Math.max(panelWidth, 1),
      y: (e.clientY - rect.top) / Math.max(rect.height, 1),
      active: true,
    })
  }

  const handlePanelLeave = () => {
    setPointer((p) => ({ ...p, active: false }))
  }

  return (
    <>
      {/* Responsive Monument Navigation Bar: ultra-slim top bar on mobile (< md), left vertical rail on desktop (>= md) */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-x-0 top-0 z-[70] flex h-[42px] w-full flex-row items-center justify-between px-3.5 md:inset-x-auto md:inset-y-0 md:left-0 md:h-auto md:w-[64px] md:flex-col md:px-0 md:py-6 lg:w-[68px]"
        style={{
          backgroundColor: COLORS.rail,
          boxShadow: '0 2px 14px rgba(20, 4, 8, 0.22)',
        }}
      >
        {/* Top (desktop) / Left (mobile): HOME mark in exact Monument condensed uppercase */}
        <button
          type="button"
          onClick={handleHome}
          aria-label="Home"
          className="cursor-pointer select-none px-1 py-0.5 text-center uppercase transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0]/70 md:py-1"
          style={{
            fontFamily: 'var(--font-nav)',
            color: COLORS.cream,
            fontSize: 'clamp(15px, 1.45vw, 20px)',
            lineHeight: 0.9,
            letterSpacing: '0.015em',
          }}
        >
          HOME
        </button>

        {/* Center: Signature two-bar hamburger (=) morphing smoothly into thick (×) */}
        <button
          type="button"
          onClick={toggleMenu}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="monument-nav-drawer"
          className="group absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0]/70 md:h-12 md:w-12"
        >
          <span
            ref={iconWrapRef}
            className="relative flex h-[11px] w-[22px] flex-col items-center justify-between md:h-[13px] md:w-[27px]"
            style={{ transformOrigin: 'center center' }}
          >
            <span
              ref={barTopRef}
              className="block h-[3px] w-full transition-opacity duration-200 group-hover:opacity-90 md:h-[4px]"
              style={{
                backgroundColor: COLORS.cream,
                transformOrigin: 'center center',
              }}
            />
            <span
              ref={barBotRef}
              className="block h-[3px] w-full transition-opacity duration-200 group-hover:opacity-90 md:h-[4px]"
              style={{
                backgroundColor: COLORS.cream,
                transformOrigin: 'center center',
              }}
            />
          </span>
        </button>

        {/* Bottom (desktop) / Right (mobile): Cart icon with live count badge */}
        <button
          type="button"
          onClick={handleCartClick}
          aria-label={`Open cart with ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
          className={[
            'relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-transform duration-200 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EDE0]/70 md:h-11 md:w-11',
            cartPulse ? 'scale-125' : '',
          ].join(' ')}
          style={{ color: COLORS.cream }}
        >
          <ShoppingBag className="h-[18px] w-[18px] md:h-[24px] md:w-[24px]" strokeWidth={2} />
          {cartCount > 0 && (
            <span
              className="absolute top-[1px] right-[0px] inline-flex h-[16px] min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums shadow-sm md:top-[3px] md:right-[2px] md:h-[18px] md:min-w-[18px] md:text-[10px]"
              style={{
                backgroundColor: COLORS.cream,
                color: COLORS.rail,
              }}
            >
              {cartCount}
            </span>
          )}
        </button>
      </aside>

      {/* Fullscreen Monument Chevron Navigation Overlay */}
      {isRendered && (
        <div
          ref={overlayRef}
          id="monument-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-x-0 top-[42px] bottom-0 z-[60] overflow-hidden md:inset-y-0 md:right-0 md:left-[64px] lg:left-[68px]"
        >
          {/* 1. Deep burgundy-black angled curtain sweeping across viewport */}
          <div
            ref={scrimRef}
            onClick={() => animateClose()}
            className="absolute inset-0 will-change-[clip-path,opacity]"
            style={{ backgroundColor: COLORS.gutter }}
          />

          {/* 2. Left Burgundy Navigation Panel with reactive chevron contour lines */}
          <div
            ref={leftPanelRef}
            onPointerMove={handlePanelMove}
            onPointerLeave={handlePanelLeave}
            className="absolute inset-0 z-20 flex flex-col justify-start overflow-hidden will-change-[clip-path]"
            style={{ backgroundColor: COLORS.panel }}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-full md:w-[54%]">
              <ContourLines pointer={pointer} />
            </div>

            {/* Stacked Navigation Links matching Monument's top-left anchor */}
            <nav
              aria-label="Menu links"
              className="relative z-10 flex w-full flex-col items-start px-6 pt-8 pb-12 sm:px-10 sm:pt-10 md:w-[49%] lg:px-12 lg:pt-11"
            >
              {navItems.map((item, idx) => {
                const isHovered = hoveredId === item.id
                const dimOthers = hoveredId !== null && !isHovered
                const sharedClass =
                  'group relative flex cursor-pointer items-center py-[0.06em] text-left uppercase focus-visible:outline-none'
                const sharedStyle = {
                  fontFamily: 'var(--font-nav)',
                  fontSize: 'clamp(2.1rem, 4.35vw, 4.35rem)',
                  lineHeight: 0.9,
                  letterSpacing: '-0.015em',
                }
                const innerContent = (
                  <span className="block overflow-hidden py-[0.04em]">
                    <span
                      ref={(el) => {
                        linkInnerRefs.current[idx] = el
                      }}
                      className="relative flex items-center will-change-transform"
                    >
                      {/* Sliding chunky Monument arrow */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[0.14em] left-0 flex items-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          color: COLORS.ivory,
                          width: '0.78em',
                          height: '0.68em',
                          opacity: isHovered ? 1 : 0,
                          transform: isHovered
                            ? 'translate3d(0, 0, 0) scale(1)'
                            : 'translate3d(-115%, 0, 0) scale(0.82)',
                        }}
                      >
                        <MonumentArrow className="h-full w-full" />
                      </span>

                      {/* Label shifts cleanly rightward on hover */}
                      <span
                        className="block transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          color: isHovered ? COLORS.ivory : COLORS.cream,
                          opacity: dimOthers ? 0.45 : 1,
                          transform: isHovered
                            ? 'translate3d(0.94em, 0, 0)'
                            : 'translate3d(0, 0, 0)',
                        }}
                      >
                        {item.lines.map((line, lIdx) => (
                          <span key={lIdx} className="block whitespace-nowrap">
                            {line}
                          </span>
                        ))}
                      </span>
                    </span>
                  </span>
                )

                if (item.href) {
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onMouseEnter={() => {
                        setHoveredId(item.id)
                        setActiveImageId(item.id)
                      }}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => {
                        setHoveredId(item.id)
                        setActiveImageId(item.id)
                      }}
                      onBlur={() => setHoveredId(null)}
                      aria-label={item.ariaLabel}
                      className={sharedClass}
                      style={sharedStyle}
                    >
                      {innerContent}
                    </a>
                  )
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    onMouseEnter={() => {
                      setHoveredId(item.id)
                      setActiveImageId(item.id)
                    }}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => {
                      setHoveredId(item.id)
                      setActiveImageId(item.id)
                    }}
                    onBlur={() => setHoveredId(null)}
                    aria-label={item.ariaLabel}
                    className={sharedClass}
                    style={sharedStyle}
                  >
                    {innerContent}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* 3. Right Angled Showcase Photo Panel (mirrors Monument's split frame) */}
          <div
            ref={rightPanelRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 hidden overflow-hidden will-change-[clip-path,opacity] md:block"
            style={{ backgroundColor: COLORS.gutter }}
          >
            <div className="absolute inset-y-0 right-0 w-[52%]">
              {navItems.map((item) => {
                const isActive = activeImageId === item.id
                const baseScale = item.imageScale ?? 1
                return (
                  <img
                    key={item.id}
                    src={item.image}
                    alt={item.imageAlt}
                    className="absolute inset-0 h-full w-full object-cover object-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? `scale(${baseScale})`
                        : `scale(${baseScale + 0.045})`,
                    }}
                  />
                )
              })}
              {/* Subtle warm burgundy-tinted vignette tying the photograph to the rail */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(82,15,29,0.22) 0%, rgba(22,4,8,0.06) 55%, rgba(22,4,8,0.28) 100%)',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
