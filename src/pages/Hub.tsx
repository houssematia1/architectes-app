import { useNavigate } from 'react-router-dom'
import { FolderOpen, Settings } from 'lucide-react'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'

export default function Hub() {
  const { loading: authLoading } = useRequireAuth()
  const { user } = useAppStore()
  const navigate = useNavigate()

  if (authLoading) return null

  const company = user?.company
  const color   = company?.primary_color ?? '#1E40AF'
  const initial = company?.name?.charAt(0).toUpperCase() ?? 'A'

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-8 pb-safe gap-10 bg-slate-50">
      {/* Large logo */}
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-56 h-56 rounded-[3rem] flex items-center justify-center shadow-xl"
          style={{ backgroundColor: color + '18' }}
        >
          {company?.logo_url ? (
            <img
              src={company.logo_url}
              alt={company.name}
              className="w-44 h-44 object-contain rounded-3xl"
            />
          ) : (
            <span
              className="text-8xl font-bold font-display"
              style={{ color }}
            >
              {initial}
            </span>
          )}
        </div>

        <p className="text-2xl font-bold font-display text-slate-900">
          Bienvenue
        </p>
      </div>

      {/* Action buttons */}
      <div className="w-full max-w-xs flex flex-col gap-3">
        <Button
          size="lg"
          fullWidth
          icon={<FolderOpen size={20} />}
          onClick={() => navigate('/projects')}
        >
          Voir tes chantiers
        </Button>

        <Button
          size="lg"
          fullWidth
          variant="secondary"
          icon={<Settings size={20} />}
          onClick={() => navigate('/settings')}
        >
          Paramètres
        </Button>
      </div>
    </div>
  )
}
