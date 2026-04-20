import { CheckCircle2, XCircle, Info, X } from 'lucide-react'
import { useAppStore } from '@/store/useStore'

const toastConfig = {
  success: {
    icon:  CheckCircle2,
    bg:    'bg-success-600',
    text:  'text-white',
  },
  error: {
    icon:  XCircle,
    bg:    'bg-danger-600',
    text:  'text-white',
  },
  info: {
    icon:  Info,
    bg:    'bg-primary-800',
    text:  'text-white',
  },
}

export function ToastContainer() {
  const { toasts, dismissToast } = useAppStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-0 inset-x-0 z-[100] flex flex-col items-center gap-2 pt-safe px-4 pt-2 pointer-events-none">
      {toasts.map(toast => {
        const cfg  = toastConfig[toast.type]
        const Icon = cfg.icon

        return (
          <div
            key={toast.id}
            className={[
              'flex items-center gap-3 w-full max-w-sm',
              'px-4 py-3 rounded-2xl shadow-modal',
              'pointer-events-auto animate-slide-down',
              cfg.bg,
            ].join(' ')}
          >
            <Icon size={18} className={cfg.text} />
            <p className={['flex-1 text-sm font-medium font-body', cfg.text].join(' ')}>
              {toast.message}
            </p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 active:opacity-100"
            >
              <X size={16} className={cfg.text} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
