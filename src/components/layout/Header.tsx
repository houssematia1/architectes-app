import { ChevronLeft, MoreVertical } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/store/useStore'

interface HeaderProps {
  title:       string
  subtitle?:   string
  showBack?:   boolean
  backTo?:     string
  rightSlot?:  React.ReactNode
  transparent?: boolean
}

export function Header({
  title,
  subtitle,
  showBack    = false,
  backTo,
  rightSlot,
  transparent = false,
}: HeaderProps) {
  const navigate = useNavigate()
  const { user }  = useAppStore()

  const handleBack = () => {
    if (backTo) navigate(backTo)
    else        navigate(-1)
  }

  return (
    <header className={[
      'sticky top-0 z-30',
      'px-4 pt-safe',
      transparent ? 'bg-transparent' : 'bg-white/95 backdrop-blur-md border-b border-slate-100',
    ].join(' ')}>
      <div className="flex items-center h-14 gap-3">
        {/* Back */}
        {showBack && (
          <button
            onClick={handleBack}
            className="shrink-0 -ml-1 p-2 rounded-full text-slate-600 active:bg-slate-100 transition-colors"
            aria-label="Retour"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        {/* Title */}
        <div className="flex-1 min-w-0">
          <h1 className={[
            'font-display font-semibold text-slate-900 truncate leading-tight',
            subtitle ? 'text-base' : 'text-lg',
          ].join(' ')}>
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-slate-400 font-body truncate mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Right slot */}
        {rightSlot && (
          <div className="shrink-0">{rightSlot}</div>
        )}
      </div>
    </header>
  )
}

// ── Home header (branded) ──────────────────────────────────────────

interface HomeHeaderProps {
  rightSlot?: React.ReactNode
}

export function HomeHeader({ rightSlot }: HomeHeaderProps) {
  const { user } = useAppStore()
  const company  = user?.company
  const color    = company?.primary_color ?? '#1E40AF'

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
      <div className="flex items-center h-16 px-5 pt-safe gap-3">
        {/* Logo / Brand */}
        <div
          className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: color + '18' }}
        >
          {company?.logo_url ? (
            <img
              src={company.logo_url}
              alt={company.name}
              className="w-7 h-7 object-contain rounded-xl"
            />
          ) : (
            <span
              className="text-sm font-bold font-display"
              style={{ color }}
            >
              {company?.name?.charAt(0).toUpperCase() ?? 'A'}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-400 font-body">Bienvenue</p>
          <p className="text-sm font-semibold font-display text-slate-900 truncate">
            {company?.name ?? 'Mon Entreprise'}
          </p>
        </div>

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </header>
  )
}
