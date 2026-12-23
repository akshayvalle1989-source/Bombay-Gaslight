import { useEffect } from 'react'
import { ExternalLink, X } from 'lucide-react'

const AIRTABLE_FORM_URL = 'https://airtable.com/appIRu3Ib0Vh2uXYD/shrOCGXINTnWVdud1'
const AIRTABLE_EMBED_URL = 'https://airtable.com/embed/appIRu3Ib0Vh2uXYD/shrOCGXINTnWVdud1'

interface BulkOrderModalProps {
  open: boolean
  onClose: () => void
}

export function BulkOrderModal({ open, onClose }: BulkOrderModalProps) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bulk and Corporate Orders Enquiry Form"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#160408]/65 backdrop-blur-sm"
      />

      {/* Modal shell styled in Bombay Gaslight burgundy & cream */}
      <div className="relative z-10 flex h-[88svh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#F4EDE0]/20 bg-[#FAF6EE] shadow-[0_28px_80px_rgba(22,4,8,0.45)] sm:h-[85vh]">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4"
          style={{ backgroundColor: '#520F1D', color: '#F4EDE0' }}
        >
          <div className="min-w-0">
            <h2
              className="truncate text-[1.25rem] uppercase leading-none tracking-[0.02em] sm:text-[1.45rem]"
              style={{ fontFamily: 'var(--font-nav)' }}
            >
              Bulk / Corporate Orders
            </h2>
            <p className="mt-1 text-[11px] text-[#F4EDE0]/75 sm:text-[12px]">
              Bombay Gaslight Stores · Visakhapatnam
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={AIRTABLE_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F4EDE0]/30 bg-[#F4EDE0]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F4EDE0] transition-colors hover:bg-[#F4EDE0]/20 sm:px-3 sm:text-[12px]"
            >
              <span className="hidden sm:inline">Open form</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bulk orders form"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#F4EDE0]/12 text-[#F4EDE0] transition-colors hover:bg-[#F4EDE0]/25 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Embedded Airtable Form */}
        <div className="relative flex-1 bg-[#FAF6EE]">
          <iframe
            className="airtable-embed h-full w-full"
            src={AIRTABLE_EMBED_URL}
            title="Bombay Gaslight Bulk and Corporate Orders Form"
            frameBorder="0"
            width="100%"
            height="100%"
            style={{ background: 'transparent', border: '0' }}
          />
        </div>
      </div>
    </div>
  )
}
