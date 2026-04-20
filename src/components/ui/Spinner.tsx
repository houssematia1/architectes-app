import { Loader2 } from 'lucide-react'

interface SpinnerProps {
  size?:    'sm' | 'md' | 'lg'
  className?: string
  fullScreen?: boolean
  label?:   string
}

const sizes = { sm: 16, md: 24, lg: 40 }

export function Spinner({ size = 'md', className = '', fullScreen = false, label }: SpinnerProps) {
  const icon = (
    <div className={['flex flex-col items-center gap-3', className].join(' ')}>
      <Loader2
        size={sizes[size]}
        className="animate-spin text-primary-600"
      />
      {label && <p className="text-sm text-slate-500 font-body">{label}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-50">
        {icon}
      </div>
    )
  }

  return icon
}

// ── Skeleton loading ───────────────────────────────────────────────

interface SkeletonProps {
  className?: string
  lines?:     number
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={[
        'bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100',
        'animate-shimmer bg-[length:200%_100%]',
        'rounded-xl',
        className,
      ].join(' ')}
    />
  )
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-3xl p-4 shadow-card space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="flex gap-4">
        <Skeleton className="h-8 flex-1" />
        <Skeleton className="h-8 flex-1" />
      </div>
    </div>
  )
}
