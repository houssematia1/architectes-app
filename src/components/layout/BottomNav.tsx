import { useLocation, useNavigate } from 'react-router-dom'
import { Home, FolderOpen, Settings, WifiOff, RefreshCw, type LucideIcon } from 'lucide-react'
import { useOfflineSync } from '@/hooks/useOfflineSync'

interface NavItem {
  path:  string
  label: string
  icon:  LucideIcon
  exact?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { path: '/',        label: 'Projets',   icon: Home,       exact: true },
  { path: '/archive', label: 'Archives',  icon: FolderOpen },
  { path: '/settings',label: 'Réglages',  icon: Settings },
]

export function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isOnline, pendingCount, syncing, triggerSync } = useOfflineSync()

  const isActive = (item: NavItem) =>
    item.exact
      ? location.pathname === item.path
      : location.pathname.startsWith(item.path)

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-100 pb-safe">
      {/* Offline / sync banner */}
      {(!isOnline || pendingCount > 0) && (
        <div
          className={[
            'flex items-center justify-between px-4 py-2',
            !isOnline ? 'bg-warning-50' : 'bg-primary-50',
          ].join(' ')}
        >
          <div className="flex items-center gap-2">
            {!isOnline
              ? <WifiOff size={14} className="text-warning-600" />
              : <RefreshCw size={14} className="text-primary-600 animate-spin" />
            }
            <span className="text-xs font-medium font-body text-slate-700">
              {!isOnline
                ? `Hors ligne — ${pendingCount > 0 ? `${pendingCount} transaction${pendingCount > 1 ? 's' : ''} en attente` : 'Mode hors ligne'}`
                : `Synchronisation (${pendingCount})…`
              }
            </span>
          </div>
          {isOnline && pendingCount > 0 && !syncing && (
            <button
              onClick={triggerSync}
              className="text-xs font-medium font-body text-primary-700 active:underline"
            >
              Sync
            </button>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center h-16">
        {NAV_ITEMS.map(item => {
          const active  = isActive(item)
          const Icon    = item.icon

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors"
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <span className={[
                'text-[10px] font-body font-medium transition-colors',
                active ? 'text-primary-700' : 'text-slate-400',
              ].join(' ')}>
                {item.label}
              </span>
              {active && (
                <span className="absolute bottom-2 w-1 h-1 rounded-full bg-primary-700" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
