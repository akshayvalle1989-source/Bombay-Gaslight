import { useRef, useState } from 'react'
import { Preloader } from './components/Preloader'
import { Navbar } from './components/Navbar'
import { HeroStoryboard, type HeroStoryboardHandle } from './components/HeroStoryboard'
import { ShopGrid } from './components/ShopGrid'
import { BurnTransition } from './components/BurnTransition'
import { AboutSection } from './components/AboutSection'
import { Footer } from './components/Footer'
import { CartDrawer, type CartEntry } from './components/CartDrawer'
import { BulkOrderModal } from './components/BulkOrderModal'
import { PRODUCTS, type ProductItem } from './data/products'

export function App() {
  const heroRef = useRef<HeroStoryboardHandle>(null)
  const [showPreloader, setShowPreloader] = useState(true)
  const [cart, setCart] = useState<CartEntry[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [bulkModalOpen, setBulkModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur))
    }, 2200)
  }

  const addProduct = (product: ProductItem) => {
    setCart((prev) => {
      const existing = prev.find((e) => e.product.id === product.id)
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id ? { ...e, quantity: e.quantity + 1 } : e
        )
      }
      return [...prev, { product, quantity: 1 }]
    })
  }

  const handleAddToCart = (product: ProductItem) => {
    addProduct(product)
    showToast(`Added ${product.name} to your counter`)
  }

  const handleAddRecipeBundle = (bundleIds: string[], title: string) => {
    bundleIds.forEach((id) => {
      const match = PRODUCTS.find((p) => p.id === id)
      if (match) addProduct(match)
    })
    showToast(`Added "${title}" pair to your order`)
  }

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((e) =>
          e.product.id === id ? { ...e, quantity: e.quantity + delta } : e
        )
        .filter((e) => e.quantity > 0)
    )
  }

  const handleRemove = (id: string) => {
    setCart((prev) => prev.filter((e) => e.product.id !== id))
  }

  const scrollToShop = () => {
    const el = document.querySelector('#shop')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const scrollToAbout = () => {
    const el = document.querySelector('#about')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const scrollToContact = () => {
    const el = document.querySelector('#site-footer')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleBulkCorporate = () => {
    setBulkModalOpen(true)
  }

  const handleWeddingGifting = () => {
    scrollToShop()
    showToast('Wedding & festive gifting — call +91 891 255 4422')
  }

  const totalCount = cart.reduce((sum, entry) => sum + entry.quantity, 0)

  return (
    <main className="relative min-h-screen w-full bg-[#d2dfef] pt-[42px] pl-0 text-[#16213e] md:pt-0 md:pl-[64px] lg:pl-[68px]">
      {showPreloader && <Preloader onComplete={() => setShowPreloader(false)} />}

      <Navbar
        cartCount={totalCount}
        onOpenCart={() => setCartOpen(true)}
        onHomeClick={() => {
          heroRef.current?.replay()
        }}
        onJumpToShop={scrollToShop}
        onBulkCorporateClick={handleBulkCorporate}
        onWeddingGiftingClick={handleWeddingGifting}
        onJumpToAbout={scrollToAbout}
        onJumpToContact={scrollToContact}
      />

      <HeroStoryboard
        ref={heroRef}
        preloaderDone={!showPreloader}
        onShopClick={scrollToShop}
        onAddRecipeBundle={handleAddRecipeBundle}
      />

      <ShopGrid onAddToCart={handleAddToCart} />

      <BurnTransition />

      <AboutSection />

      <Footer
        onHomeClick={() => {
          heroRef.current?.replay()
        }}
        onJumpToShop={scrollToShop}
        onJumpToRecipes={() => heroRef.current?.jumpToRecipes()}
        onJumpToAbout={scrollToAbout}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        onClear={() => setCart([])}
      />

      <BulkOrderModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
      />

      {/* Subtle floating cart toast */}
      <div
        role="status"
        aria-live="polite"
        className={[
          'fixed bottom-5 right-4 left-4 z-[85] rounded-xl bg-[#16213e] px-4 py-2.5 text-center text-xs font-semibold text-[#fce89a] shadow-xl transition-all duration-300 sm:left-auto sm:right-5 sm:text-left',
          toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none',
        ].join(' ')}
      >
        {toast}
      </div>
    </main>
  )
}

export default App
