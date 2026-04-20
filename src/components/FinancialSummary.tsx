import { TrendingUp, TrendingDown, Scale } from 'lucide-react'

interface FinancialSummaryProps {
  income:    number
  expense:   number
  label?:    string
  compact?:  boolean
  className?: string
}

function formatAmount(n: number): string {
  return new Intl.NumberFormat('fr-TN', {
    style:                 'decimal',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(n) + ' TND'
}

export function FinancialSummary({
  income,
  expense,
  label    = 'Résumé financier',
  compact  = false,
  className = '',
}: FinancialSummaryProps) {
  const balance    = income - expense
  const isPositive = balance >= 0

  if (compact) {
    return (
      <div className={['flex items-center gap-4', className].join(' ')}>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-success-500 shrink-0" />
          <span className="text-xs font-body text-slate-500">
            {formatAmount(income)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-danger-500 shrink-0" />
          <span className="text-xs font-body text-slate-500">
            {formatAmount(expense)}
          </span>
        </div>
        <div className="ml-auto">
          <span className={[
            'text-sm font-semibold font-display',
            isPositive ? 'text-success-600' : 'text-danger-600',
          ].join(' ')}>
            {isPositive ? '+' : ''}{formatAmount(balance)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={['space-y-3', className].join(' ')}>
      {label && (
        <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide">
          {label}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {/* Income */}
        <div className="bg-success-50 rounded-2xl p-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <TrendingUp size={14} className="text-success-600" />
            <span className="text-xs font-body font-medium text-success-700">Acomptes</span>
          </div>
          <span className="text-base font-bold font-display text-success-700 leading-none">
            {formatAmount(income)}
          </span>
        </div>

        {/* Expense */}
        <div className="bg-danger-50 rounded-2xl p-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <TrendingDown size={14} className="text-danger-600" />
            <span className="text-xs font-body font-medium text-danger-700">Dépenses</span>
          </div>
          <span className="text-base font-bold font-display text-danger-700 leading-none">
            {formatAmount(expense)}
          </span>
        </div>

        {/* Balance */}
        <div className={[
          'rounded-2xl p-3 flex flex-col gap-1.5',
          isPositive ? 'bg-primary-50' : 'bg-warning-50',
        ].join(' ')}>
          <div className="flex items-center gap-1.5">
            <Scale size={14} className={isPositive ? 'text-primary-600' : 'text-warning-600'} />
            <span className={[
              'text-xs font-body font-medium',
              isPositive ? 'text-primary-700' : 'text-warning-700',
            ].join(' ')}>
              Solde
            </span>
          </div>
          <span className={[
            'text-base font-bold font-display leading-none',
            isPositive ? 'text-primary-700' : 'text-warning-700',
          ].join(' ')}>
            {isPositive ? '+' : ''}{formatAmount(balance)}
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Currency formatter export ──────────────────────────────────────

export { formatAmount }
