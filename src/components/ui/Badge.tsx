type BadgeVariant = 'primary' | 'success' | 'danger' | 'warning' | 'slate' | 'interior' | 'exterior'

interface BadgeProps {
  variant?:  BadgeVariant
  children:  React.ReactNode
  dot?:      boolean
  className?: string
}

const variants: Record<BadgeVariant, string> = {
  primary:  'bg-primary-100 text-primary-800',
  success:  'bg-success-100 text-success-700',
  danger:   'bg-danger-100 text-danger-700',
  warning:  'bg-warning-100 text-warning-600',
  slate:    'bg-slate-100 text-slate-600',
  interior: 'bg-violet-100 text-violet-800',
  exterior: 'bg-amber-100 text-amber-800',
}

const dotColors: Record<BadgeVariant, string> = {
  primary:  'bg-primary-500',
  success:  'bg-success-500',
  danger:   'bg-danger-500',
  warning:  'bg-warning-500',
  slate:    'bg-slate-400',
  interior: 'bg-violet-500',
  exterior: 'bg-amber-500',
}

export function Badge({ variant = 'slate', children, dot = false, className = '' }: BadgeProps) {
  return (
    <span className={[
      'inline-flex items-center gap-1.5',
      'px-2.5 py-0.5 rounded-full',
      'text-xs font-medium font-body',
      variants[variant],
      className,
    ].join(' ')}>
      {dot && <span className={['w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant]].join(' ')} />}
      {children}
    </span>
  )
}
