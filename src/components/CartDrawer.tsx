import { useState } from 'react'
import { Check, Minus, Plus, Trash2, X } from 'lucide-react'
import { formatINR, type ProductItem } from '../data/products'

export interface CartEntry {
  product: ProductItem
  quantity: number
}

interface CartDrawerProps {
  open: boolean
  items: CartEntry[]
  onClose: () => void
  onUpdateQty: (id: string, delta: number) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const [checkedOut, setCheckedOut] = useState(false)

  const subtotal = items.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  )

  const handleCheckout = () => {
    setCheckedOut(true)
    setTimeout(() => {
      onClear()
      setCheckedOut(false)
      onClose()
    }, 2100)
  }

  return (
    <>
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={[
          'fixed inset-0 z-[80] bg-[#16213e]/35 backdrop-blur-[3px] transition-opacity duration-300',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
      />

      <aside
        aria-label="Shopping cart"
        aria-hidden={!open}
        className={[
          'fixed top-0 right-0 z-[90] flex h-full w-full max-w-md flex-col bg-[#eef3fa] text-[#16213e]',
          'border-l border-[#16213e]/12 shadow-[-20px_0_60px_rgba(22,33,62,0.18)]',
          'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none',
        ].join(' ')}
      >
        <div className="flex items-center justify-between border-b border-[#16213e]/10 px-6 py-5">
          <div>
            <h2 className="font-editorial text-2xl font-black text-[#8b3e1b]">
              Your counter
            </h2>
            <p className="text-xs text-[#4a5a78]">
              {items.reduce((s, e) => s + e.quantity, 0)} appliance(s) selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#16213e]/8 text-[#16213e] transition-colors hover:bg-[#16213e]/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {checkedOut ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2f7a53] text-white shadow-lg">
                <Check className="h-7 w-7" strokeWidth={2.5} />
              </div>
              <p className="font-editorial text-3xl font-black text-[#8b3e1b]">
                Order placed!
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#4a5a78]">
                Your colorful kitchen essentials are reserved with Bombay Gaslight Stores.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-editorial text-2xl font-bold text-[#16213e]/70">
                Nothing on the counter yet.
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#4a5a78]">
                Add any appliance from the grid or tap a recipe sticky note to grab a curated pair.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="flex items-center gap-4 rounded-2xl border border-[#16213e]/8 bg-white/75 p-3 shadow-xs"
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#d2dfef]">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial truncate text-[16px] font-extrabold text-[#8b3e1b]">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="cursor-pointer text-[#4a5a78] transition-colors hover:text-[#c54b35]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#4a5a78]">
                      <span
                        className="h-2 w-2 rounded-full border border-[#16213e]/20"
                        style={{ backgroundColor: product.swatchHex }}
                      />
                      <span>{product.colorLabel}</span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-[#16213e]/12 bg-[#eef3fa] px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label="Decrease quantity"
                          className="cursor-pointer p-0.5 text-[#16213e] hover:text-[#8b3e1b]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[16px] text-center text-xs font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label="Increase quantity"
                          className="cursor-pointer p-0.5 text-[#16213e] hover:text-[#8b3e1b]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#16213e]">
                        {formatINR(product.price * quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && !checkedOut && (
          <div className="border-t border-[#16213e]/10 bg-white/70 px-6 py-5 backdrop-blur-sm">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#4a5a78]">Subtotal</span>
              <span className="font-editorial text-2xl font-black text-[#16213e]">
                {formatINR(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="btn-butter w-full cursor-pointer rounded-xl py-3 text-sm font-bold tracking-[0.01em]"
            >
              Reserve my order
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
