import { type HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  pressable?: boolean
}

const paddingClasses = {
  none: '',
  sm:   'p-3',
  md:   'p-4',
  lg:   'p-5',
}

export function Card({
  padding    = 'md',
  pressable  = false,
  className  = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'bg-white rounded-3xl shadow-card',
        paddingClasses[padding],
        pressable && 'active:scale-[0.98] transition-transform duration-100 cursor-pointer',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardSection({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={['px-4 py-3 border-t border-slate-100 first:border-t-0', className].join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}
