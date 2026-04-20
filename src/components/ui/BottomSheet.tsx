import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface BottomSheetProps {
  open:      boolean
  onClose:   () => void
  title?:    string
  children:  React.ReactNode
  fullHeight?: boolean
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  fullHeight = false,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose()
  }

  // Close on ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  // Prevent body scroll when open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end"
      onClick={handleBackdropClick}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" />

      {/* Sheet */}
      <div
        ref={sheetRef}
        className={[
          'relative w-full bg-white rounded-t-[2rem] shadow-modal',
          'animate-slide-up safe-area-bottom',
          fullHeight ? 'max-h-[92vh]' : 'max-h-[85vh]',
          'flex flex-col',
        ].join(' ')}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 bg-slate-200 rounded-full" />
        </div>

        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 shrink-0">
            <h2 className="text-lg font-semibold font-display text-slate-900">{title}</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 active:bg-slate-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  )
}

// ── Confirmation modal ─────────────────────────────────────────────

interface ConfirmSheetProps {
  open:      boolean
  onClose:   () => void
  onConfirm: () => void
  title:     string
  message:   string
  confirmLabel?: string
  danger?:   boolean
  loading?:  boolean
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmer',
  danger       = false,
  loading      = false,
}: ConfirmSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="px-5 py-4 space-y-5">
        <p className="text-sm font-body text-slate-600 leading-relaxed">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 h-12 rounded-2xl border border-slate-200 text-sm font-medium font-body text-slate-700 active:bg-slate-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={[
              'flex-1 h-12 rounded-2xl text-sm font-medium font-body text-white',
              'disabled:opacity-50 active:scale-[0.97] transition-transform',
              danger ? 'bg-danger-600' : 'bg-primary-800',
            ].join(' ')}
          >
            {loading ? '…' : confirmLabel}
          </button>
        </div>
        {/* iOS safe area */}
        <div className="pb-safe" />
      </div>
    </BottomSheet>
  )
}
