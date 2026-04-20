interface ProgressBarProps {
  income:    number
  expense:   number
  className?: string
  showLabels?: boolean
  size?:     'sm' | 'md'
}

export function ProgressBar({
  income,
  expense,
  className  = '',
  showLabels = false,
  size       = 'md',
}: ProgressBarProps) {
  const total  = income + expense
  const iPct   = total > 0 ? Math.round((income  / total) * 100) : 0
  const ePct   = total > 0 ? Math.round((expense / total) * 100) : 0

  const height = size === 'sm' ? 'h-1.5' : 'h-2'

  return (
    <div className={['flex flex-col gap-1', className].join(' ')}>
      {showLabels && (
        <div className="flex justify-between text-xs font-body text-slate-400">
          <span>Acomptes</span>
          <span>Dépenses</span>
        </div>
      )}
      <div className={['w-full bg-slate-100 rounded-full overflow-hidden flex', height].join(' ')}>
        {income > 0 && (
          <div
            className="bg-success-500 h-full transition-all duration-500 ease-out"
            style={{ width: `${iPct}%` }}
          />
        )}
        {expense > 0 && (
          <div
            className="bg-danger-500 h-full transition-all duration-500 ease-out"
            style={{ width: `${ePct}%` }}
          />
        )}
      </div>
    </div>
  )
}

// ── Linear progress (0–100) ────────────────────────────────────────

interface LinearProgressProps {
  value:      number  // 0–100
  color?:     'primary' | 'success' | 'warning' | 'danger'
  className?: string
  size?:      'sm' | 'md'
  animated?:  boolean
}

const colorClasses = {
  primary: 'bg-primary-600',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger:  'bg-danger-500',
}

export function LinearProgress({
  value,
  color     = 'primary',
  className = '',
  size      = 'md',
  animated  = false,
}: LinearProgressProps) {
  const clamped = Math.min(100, Math.max(0, value))
  const height  = size === 'sm' ? 'h-1.5' : 'h-2'

  return (
    <div className={['w-full bg-slate-100 rounded-full overflow-hidden', height, className].join(' ')}>
      <div
        className={[
          'h-full rounded-full transition-all duration-700 ease-out',
          colorClasses[color],
          animated && 'animate-pulse',
        ].filter(Boolean).join(' ')}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
