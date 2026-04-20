import { useRef, useState } from 'react'
import { Camera, Image, X, Loader2, ZoomIn } from 'lucide-react'
import { compressImage, revokePreview } from '@/lib/imageCompression'

interface PhotoCaptureProps {
  onCapture:  (file: File, previewUrl: string) => void
  onRemove?:  () => void
  preview?:   string | null
  disabled?:  boolean
  label?:     string
}

export function PhotoCapture({
  onCapture,
  onRemove,
  preview,
  disabled = false,
  label    = 'Photo du reçu',
}: PhotoCaptureProps) {
  const cameraRef  = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [compressing, setCompressing] = useState(false)
  const [error,       setError]       = useState<string | null>(null)
  const [lightbox,    setLightbox]    = useState(false)

  async function handleFile(file: File | null | undefined) {
    if (!file) return
    setError(null)
    setCompressing(true)

    try {
      const result = await compressImage(file)
      onCapture(result.file, result.preview)
    } catch (err) {
      setError('Impossible de traiter cette photo. Réessayez.')
    } finally {
      setCompressing(false)
    }
  }

  function handleRemove() {
    if (preview) revokePreview(preview)
    onRemove?.()
    // Reset input values
    if (cameraRef.current)  cameraRef.current.value  = ''
    if (galleryRef.current) galleryRef.current.value = ''
  }

  // ── Preview mode ────────────────────────────────────────────────

  if (preview) {
    return (
      <>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium font-body text-slate-700">{label}</span>
          <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100">
            <img
              src={preview}
              alt="Reçu"
              className="w-full h-full object-cover"
              onClick={() => setLightbox(true)}
            />
            {/* Actions overlay */}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-2 bg-gradient-to-t from-black/40 to-transparent">
              <button
                onClick={() => setLightbox(true)}
                className="flex items-center gap-1 text-xs text-white font-body bg-black/20 rounded-lg px-2 py-1 active:bg-black/40"
              >
                <ZoomIn size={12} />
                Agrandir
              </button>
              {!disabled && (
                <button
                  onClick={handleRemove}
                  className="p-1.5 bg-black/30 rounded-lg active:bg-red-500/80 transition-colors"
                >
                  <X size={14} className="text-white" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Lightbox */}
        {lightbox && (
          <div
            className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setLightbox(false)}
          >
            <button
              onClick={() => setLightbox(false)}
              className="absolute top-safe right-4 p-2 text-white opacity-80 active:opacity-100"
            >
              <X size={24} />
            </button>
            <img
              src={preview}
              alt="Reçu"
              className="max-w-full max-h-full object-contain rounded-xl"
            />
          </div>
        )}
      </>
    )
  }

  // ── Capture mode ────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium font-body text-slate-700">{label}</span>

      <div className="flex gap-3">
        {/* Camera button */}
        <label
          className={[
            'flex-1 flex flex-col items-center justify-center gap-2',
            'h-24 rounded-2xl border-2 border-dashed',
            'transition-colors cursor-pointer',
            disabled || compressing
              ? 'border-slate-200 bg-slate-50 opacity-50 pointer-events-none'
              : 'border-primary-200 bg-primary-50 active:bg-primary-100',
          ].join(' ')}
        >
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={disabled || compressing}
            onChange={e => handleFile(e.target.files?.[0])}
          />
          {compressing ? (
            <Loader2 size={20} className="animate-spin text-primary-600" />
          ) : (
            <>
              <Camera size={22} className="text-primary-600" />
              <span className="text-xs font-body font-medium text-primary-700">Appareil photo</span>
            </>
          )}
        </label>

        {/* Gallery button */}
        <label
          className={[
            'flex-1 flex flex-col items-center justify-center gap-2',
            'h-24 rounded-2xl border-2 border-dashed',
            'transition-colors cursor-pointer',
            disabled || compressing
              ? 'border-slate-200 bg-slate-50 opacity-50 pointer-events-none'
              : 'border-slate-200 bg-slate-50 active:bg-slate-100',
          ].join(' ')}
        >
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={disabled || compressing}
            onChange={e => handleFile(e.target.files?.[0])}
          />
          <Image size={22} className="text-slate-500" />
          <span className="text-xs font-body font-medium text-slate-600">Galerie</span>
        </label>
      </div>

      {error && (
        <p className="text-xs text-danger-600 font-body">{error}</p>
      )}
    </div>
  )
}
