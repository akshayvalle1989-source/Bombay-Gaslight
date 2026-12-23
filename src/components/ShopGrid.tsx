import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Heart, Plus } from 'lucide-react'
import { formatINR, PRODUCTS, type ProductItem } from '../data/products'

interface ShopGridProps {
  onAddToCart: (product: ProductItem) => void
}

/**
 * Diagonal 3D depth-of-field runway queue slots matching the Odaline lookbook
 * carousel choreography. Kept strictly at z: 10..35 so buttons/controls (z-50)
 * ALWAYS receive taps on mobile and desktop.
 */
const DESKTOP_QUEUE_SLOTS = [
  { x: 24, y: 54, scale: 1.0, blur: 0, opacity: 1.0, z: 35 },
  { x: 57, y: 47, scale: 0.66, blur: 1.2, opacity: 0.94, z: 30 },
  { x: 74, y: 42, scale: 0.46, blur: 3.4, opacity: 0.78, z: 25 },
  { x: 85, y: 39, scale: 0.33, blur: 5.8, opacity: 0.56, z: 20 },
  { x: 92, y: 37, scale: 0.24, blur: 8.5, opacity: 0.34, z: 15 },
  { x: 97, y: 36, scale: 0.18, blur: 11.5, opacity: 0.16, z: 10 },
]

const MOBILE_QUEUE_SLOTS = [
  { x: 46, y: 54, scale: 1.0, blur: 0, opacity: 1.0, z: 35 },
  { x: 88, y: 50, scale: 0.58, blur: 1.6, opacity: 0.65, z: 30 },
  { x: 112, y: 48, scale: 0.38, blur: 3.8, opacity: 0.28, z: 25 },
  { x: 125, y: 46, scale: 0.25, blur: 6, opacity: 0, z: 20 },
  { x: -12, y: 48, scale: 0.38, blur: 3.8, opacity: 0, z: 15 },
  { x: 2, y: 50, scale: 0.5, blur: 2.2, opacity: 0.35, z: 10 },
]

export function ShopGrid({ onAddToCart }: ShopGridProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  )
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({})
  const [liked, setLiked] = useState<Record<string, boolean>>({})
  const [dragHover, setDragHover] = useState<{ visible: boolean; x: number; y: number }>({
    visible: false,
    x: 0,
    y: 0,
  })
  const dragStartX = useRef<number | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const sync = () => setIsMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const slots = isMobile ? MOBILE_QUEUE_SLOTS : DESKTOP_QUEUE_SLOTS

  const count = PRODUCTS.length
  const activeProduct = PRODUCTS[activeIndex]
  const nextProduct = PRODUCTS[(activeIndex + 1) % count]

  const step = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + count) % count)
  }

  const handleAdd = (product: ProductItem) => {
    onAddToCart(product)
    setRecentlyAdded((prev) => ({ ...prev, [product.id]: true }))
    window.setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [product.id]: false }))
    }, 1150)
  }

  const toggleLike = (id: string) => {
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Pointer drag-to-scrub across the runway stage (exact Odaline feel)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    dragStartX.current = e.clientX
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return
    const dx = e.clientX - dragStartX.current
    dragStartX.current = null
    if (Math.abs(dx) > 42) {
      step(dx < 0 ? 1 : -1)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    setDragHover({
      visible: true,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  }

  return (
    <section
      id="shop"
      aria-label="Popular kitchen appliances runway showcase"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative w-full overflow-hidden bg-[#d2dfef] pt-16 pb-12 sm:pt-20 sm:pb-16 outline-none"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Compact section lead matching the editorial brand voice */}
        <div className="mb-8 flex flex-col gap-3 sm:mb-10 md:flex-row md:items-end md:justify-between">
          <h2 className="font-editorial text-[2.4rem] leading-[0.98] font-black tracking-[-0.025em] text-[#8b3e1b] sm:text-[3.3rem] lg:text-[3.8rem]">
            Can&apos;t pick just one? Start with six.
          </h2>
          <p className="max-w-xs text-[13px] leading-relaxed text-[#24324f] md:pb-1.5">
            Drag, click any piece in line, or tap the dashes to step through the counter collection.
          </p>
        </div>

        {/* Odaline-style asymmetric split: clean product rail (left) + depth-of-field runway (right) */}
        <div className="grid grid-cols-1 overflow-hidden rounded-[26px] border border-[#16213e]/10 bg-[#d5e2f2] shadow-[0_22px_60px_rgba(22,33,62,0.10)] lg:grid-cols-[290px_1fr] xl:grid-cols-[310px_1fr]">
          {/* ================= LEFT SIDEBAR: Active & Next Piece Cards ================= */}
          <aside className="order-2 flex flex-row divide-x divide-[#16213e]/10 border-t border-[#16213e]/10 bg-[#f6f9fd]/92 backdrop-blur-md lg:order-1 lg:flex-col lg:divide-x-0 lg:divide-y lg:border-t-0 lg:border-r">
            {[
              { item: activeProduct, badge: 'In focus', primary: true },
              { item: nextProduct, badge: 'Up next', primary: false },
            ].map(({ item, badge, primary }) => {
              const isAdded = Boolean(recentlyAdded[item.id])
              const isLiked = Boolean(liked[item.id])
              return (
                <div
                  key={`${badge}-${item.id}`}
                  className={[
                    'group flex flex-1 flex-col justify-between p-4 sm:p-5 transition-colors duration-300',
                    primary ? 'bg-[#fbfdff]' : 'bg-[#f2f6fc]/80 hover:bg-[#fbfdff]',
                  ].join(' ')}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a5a78]">
                      {badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLike(item.id)}
                      aria-label={isLiked ? `Remove ${item.name} from favorites` : `Save ${item.name}`}
                      className="cursor-pointer rounded-full p-1 text-[#16213e]/55 transition-colors hover:bg-[#16213e]/6 hover:text-[#c54b35]"
                    >
                      <Heart
                        className={[
                          'h-3.5 w-3.5 transition-colors',
                          isLiked ? 'fill-[#c54b35] text-[#c54b35]' : '',
                        ].join(' ')}
                      />
                    </button>
                  </div>

                  {/* Seamless studio preview thumbnail */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!primary) step(1)
                    }}
                    className="relative mx-auto flex h-28 w-full cursor-pointer items-center justify-center sm:h-36 lg:h-40"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="max-h-full max-w-full rounded-xl object-contain transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      style={{
                        WebkitMaskImage:
                          'radial-gradient(ellipse 72% 72% at 50% 50%, black 66%, transparent 99%)',
                        maskImage:
                          'radial-gradient(ellipse 72% 72% at 50% 50%, black 66%, transparent 99%)',
                      }}
                    />
                  </button>

                  {/* Product metadata & quick + add-to-cart trigger */}
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold uppercase tracking-[0.06em] text-[#16213e]">
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full border border-[#16213e]/20"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                        <span className="text-[12px] font-semibold text-[#4a5a78]">
                          {formatINR(item.price)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      aria-label={`Add ${item.name} to cart`}
                      className={[
                        'flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200',
                        isAdded
                          ? 'border-[#2f7a53] bg-[#2f7a53] text-white scale-105'
                          : 'border-[#16213e]/20 bg-white text-[#16213e] hover:border-[#8b3e1b] hover:bg-[#fce89a]',
                      ].join(' ')}
                    >
                      {isAdded ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      ) : (
                        <Plus className="h-4 w-4" strokeWidth={1.8} />
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </aside>

          {/* ================= RIGHT MAIN STAGE: Perspective Queue Runway ================= */}
          <div className="order-1 flex flex-col lg:order-2">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerMove={handlePointerMove}
              onPointerLeave={() => {
                dragStartX.current = null
                setDragHover((p) => ({ ...p, visible: false }))
              }}
              className="relative h-[330px] sm:h-[420px] lg:h-[590px] w-full select-none overflow-hidden cursor-grab active:cursor-grabbing"
              style={{
                touchAction: 'pan-y',
                background:
                  'radial-gradient(ellipse 84% 72% at 32% 48%, #e4edf8 0%, #d4e1f0 48%, #c3d4e8 100%)',
              }}
            >
              {/* Subtle soft studio horizon floor reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(190,208,230,0) 0%, rgba(182,200,224,0.38) 100%)',
                }}
              />

              {/* Top-right Odaline editorial header */}
              <div className="pointer-events-none absolute top-4 right-4 z-50 max-w-xs text-right sm:top-8 sm:right-9">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#4a5a78] sm:text-[10px] sm:tracking-[0.22em]">
                  Counter Collection
                </p>
                <p className="mt-0.5 text-[15px] font-medium uppercase tracking-[0.14em] text-[#16213e] sm:mt-1 sm:text-[21px] sm:tracking-[0.16em]">
                  Essentials 2026
                </p>
                <p className="mt-2 hidden text-[11.5px] leading-relaxed text-[#354668] sm:block">
                  Poppy enamel, mirror-brushed steel, and forged brass built to live proudly on the marble.
                </p>
              </div>

              {/* Subtle floating circular drag cursor badge (desktop only) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-50 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#16213e]/35 bg-white/45 text-[#16213e] backdrop-blur-sm transition-opacity duration-200 lg:flex"
                style={{
                  left: dragHover.x,
                  top: dragHover.y,
                  opacity: dragHover.visible ? 0.9 : 0,
                }}
              >
                <ChevronLeft className="h-3.5 w-3.5 -mr-0.5" strokeWidth={1.7} />
                <ChevronRight className="h-3.5 w-3.5 -ml-0.5" strokeWidth={1.7} />
              </div>

              {/* All 6 appliances arranged in receding diagonal depth-of-field queue (z: 10..35) */}
              {PRODUCTS.map((product, idx) => {
                const offset = (idx - activeIndex + count) % count
                const slot = slots[offset]
                const isFront = offset === 0

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      if (!isFront) setActiveIndex(idx)
                    }}
                    aria-label={`View ${product.name}`}
                    className={[
                      'absolute outline-none',
                      isFront ? 'cursor-default' : 'cursor-pointer',
                    ].join(' ')}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      width: isMobile ? 'clamp(220px, 66%, 320px)' : 'clamp(235px, 39%, 440px)',
                      zIndex: slot.z,
                      opacity: slot.opacity,
                      transform: `translate3d(-50%, -50%, 0) scale(${slot.scale})`,
                      filter: slot.blur > 0 ? `blur(${slot.blur}px)` : 'none',
                      transition:
                        'left 700ms cubic-bezier(0.22, 1, 0.36, 1), top 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 540ms ease, filter 600ms ease',
                      willChange: 'transform, left, top, opacity',
                    }}
                  >
                    {/* Soft realistic contact shadow beneath each standing appliance */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 bottom-[8%] h-[10%] w-[64%] -translate-x-1/2 rounded-full blur-xl"
                      style={{
                        background: isFront
                          ? 'rgba(22, 33, 62, 0.22)'
                          : 'rgba(22, 33, 62, 0.14)',
                      }}
                    />

                    {/* Product image with feathered radial mask blending seamlessly into #D4E1F0 runway */}
                    <img
                      src={product.image}
                      alt={`${product.name} in ${product.colorLabel}`}
                      draggable={false}
                      className="relative block h-auto w-full rounded-2xl object-contain"
                      style={{
                        WebkitMaskImage:
                          'radial-gradient(ellipse 68% 66% at 50% 50%, black 58%, transparent 98%)',
                        maskImage:
                          'radial-gradient(ellipse 68% 66% at 50% 50%, black 58%, transparent 98%)',
                      }}
                    />
                  </button>
                )
              })}

              {/* Prev / Next arrows (z-50, always clickable!) */}
              <div className="absolute bottom-4 left-4 z-50 flex items-center gap-2 lg:bottom-7 lg:left-7">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous appliance"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#16213e]/18 bg-white/80 text-[#16213e] shadow-sm backdrop-blur-sm transition-all hover:bg-[#fce89a] hover:border-[#d1a332] lg:h-9 lg:w-9"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next appliance"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#16213e]/18 bg-white/80 text-[#16213e] shadow-sm backdrop-blur-sm transition-all hover:bg-[#fce89a] hover:border-[#d1a332] lg:h-9 lg:w-9"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Desktop-only corner Look Callout overlaid safely at z-50 */}
              <div className="hidden lg:flex lg:absolute lg:right-9 lg:bottom-7 lg:z-50 lg:flex-col lg:items-end lg:text-right">
                <p
                  key={`dt-${activeProduct.id}`}
                  className="font-editorial text-[1.95rem] italic leading-none font-bold text-[#8b3e1b] transition-all duration-300"
                >
                  {activeProduct.name}
                </p>

                <p className="mt-1.5 text-[2.25rem] font-light leading-none tracking-[0.18em] text-[#16213e]">
                  ITEM {String(activeIndex + 1).padStart(2, '0')}
                </p>

                <p className="mt-2 max-w-[260px] text-[12px] leading-snug text-[#2b3b5e]">
                  {activeProduct.description}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center justify-end gap-4">
                  <button
                    type="button"
                    onClick={() => handleAdd(activeProduct)}
                    className={[
                      'btn-butter inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] font-bold tracking-[0.02em]',
                      recentlyAdded[activeProduct.id]
                        ? '!bg-[#2f7a53] !from-[#2f7a53] !to-[#256444] !text-white !shadow-[0_3px_0_#1a4730]'
                        : '',
                    ].join(' ')}
                  >
                    {recentlyAdded[activeProduct.id] ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                        <span>Added to cart</span>
                      </>
                    ) : (
                      <span>Add to cart · {formatINR(activeProduct.price)}</span>
                    )}
                  </button>

                  {/* Horizontal 6-dash progress selector (matching odaline.mp4) */}
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Select appliance">
                    {PRODUCTS.map((p, idx) => {
                      const isCurrent = idx === activeIndex
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={`Show ${p.name}`}
                          onClick={() => setActiveIndex(idx)}
                          className={[
                            'h-[2.5px] cursor-pointer rounded-full transition-all duration-300',
                            isCurrent
                              ? 'w-5 bg-[#16213e]'
                              : 'w-2.5 bg-[#16213e]/28 hover:bg-[#16213e]/55',
                          ].join(' ')}
                        />
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Dedicated mobile/tablet product bar BELOW the image stage — zero overlap, guaranteed tap targets */}
            <div className="relative z-20 flex flex-col gap-3 border-t border-[#16213e]/10 bg-[#eef4fb] px-4 py-4 sm:px-6 lg:hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-editorial text-[1.35rem] italic leading-tight font-bold text-[#8b3e1b] sm:text-[1.6rem]">
                    {activeProduct.name}
                  </p>
                  <p className="mt-1 text-[12px] leading-snug text-[#2b3b5e]">
                    {activeProduct.description}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-semibold tracking-[0.14em] text-[#4a5a78] uppercase">
                  {String(activeIndex + 1).padStart(2, '0')}/{String(count).padStart(2, '0')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleAdd(activeProduct)}
                  className={[
                    'btn-butter flex-1 min-h-[44px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold tracking-[0.02em]',
                    recentlyAdded[activeProduct.id]
                      ? '!bg-[#2f7a53] !from-[#2f7a53] !to-[#256444] !text-white !shadow-[0_3px_0_#1a4730]'
                      : '',
                  ].join(' ')}
                >
                  {recentlyAdded[activeProduct.id] ? (
                    <>
                      <Check className="h-4 w-4" strokeWidth={2.8} />
                      <span>Added to cart</span>
                    </>
                  ) : (
                    <span>Add to cart · {formatINR(activeProduct.price)}</span>
                  )}
                </button>

                <div className="flex shrink-0 items-center gap-1.5" role="tablist" aria-label="Select appliance">
                  {PRODUCTS.map((p, idx) => {
                    const isCurrent = idx === activeIndex
                    return (
                      <button
                        key={`mob-${p.id}`}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Show ${p.name}`}
                        onClick={() => setActiveIndex(idx)}
                        className={[
                          'h-[3px] cursor-pointer rounded-full transition-all duration-300',
                          isCurrent
                            ? 'w-5 bg-[#16213e]'
                            : 'w-2 bg-[#16213e]/28',
                        ].join(' ')}
                      />
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
