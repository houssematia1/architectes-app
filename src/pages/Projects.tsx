import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, LogOut, MoreVertical, ChevronRight, Home } from 'lucide-react'
import { projectsService } from '@/services/projects.service'
import { phasesService } from '@/services/phases.service'
import { authService } from '@/services/auth.service'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { HomeHeader } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { BottomSheet, ConfirmSheet } from '@/components/ui/BottomSheet'
import { Input, Textarea } from '@/components/ui/Input'
import { CardSkeleton } from '@/components/ui/Spinner'
import { formatAmount } from '@/components/FinancialSummary'
import type { Project } from '@/types'

const STATUS_LABELS = { active: 'En cours', completed: 'Terminé', archived: 'Annulé' }
const STATUS_BADGE  = { active: 'success', completed: 'primary', archived: 'danger' } as const

export default function Projects() {
  const { user, projects, setProjects, addProject, updateProject, removeProject, showToast } = useAppStore()
  const { loading: authLoading } = useRequireAuth()
  const navigate = useNavigate()

  const [loading,      setLoading]      = useState(projects.length === 0)
  const [search,       setSearch]       = useState('')
  const [createOpen,   setCreateOpen]   = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [saving,       setSaving]       = useState(false)
  const [deleting,     setDeleting]     = useState(false)
  const [financials,   setFinancials]   = useState<Record<string, { income: number; expense: number }>>({})

  const [form, setForm] = useState({ name: '', client_name: '', client_email: '', notes: '' })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!user?.company_id) return
    loadProjects()
  }, [user?.company_id])

  async function loadProjects() {
    if (!user?.company_id) return
    const hasCache = projects.length > 0
    if (!hasCache) setLoading(true)
    try {
      const data = await projectsService.getAll(user.company_id)
      if (!hasCache) setProjects(data)

      // Load financials for each project — always instant from Dexie
      const projectList = hasCache ? projects : data
      const finMap: Record<string, { income: number; expense: number }> = {}
      await Promise.all(
        projectList.map(async p => {
          const f = await projectsService.getFinancials(p.id)
          finMap[p.id] = { income: f.total_income, expense: f.total_expense }
        })
      )
      setFinancials(finMap)
    } catch {
      if (!hasCache) showToast('error', 'Impossible de charger les projets.')
    } finally {
      setLoading(false)
    }
  }

  function validateForm() {
    const errors: Record<string, string> = {}
    if (!form.name.trim())        errors.name        = 'Le nom du chantier est requis.'
    if (!form.client_name.trim()) errors.client_name = 'Le nom du client est requis.'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!validateForm() || !user?.company_id) return
    setSaving(true)
    try {
      const project = await projectsService.create(user.company_id, form)
      addProject(project)
      setCreateOpen(false)
      setForm({ name: '', client_name: '', client_email: '', notes: '' })
      showToast('success', 'Chantier créé avec succès !')
      navigate(`/project/${project.id}`)
    } catch (err) {
      showToast('error', 'Erreur lors de la création.')
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(projectId: string, status: Project['status']) {
    try {
      await projectsService.updateStatus(projectId, status)
      updateProject(projectId, { status })
      showToast('success', `Statut mis à jour : ${STATUS_LABELS[status]}`)
    } catch {
      showToast('error', 'Impossible de modifier le statut.')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await projectsService.delete(deleteTarget.id)
      removeProject(deleteTarget.id)
      showToast('success', 'Chantier supprimé.')
    } catch {
      showToast('error', 'Impossible de supprimer ce chantier.')
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  async function handleSignOut() {
    try { await authService.signOut() } catch { /* ignore */ }
    navigate('/login', { replace: true })
  }

  const filtered   = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.client_name.toLowerCase().includes(search.toLowerCase())
  )
  const active    = filtered.filter(p => p.status === 'active')
  const completed = filtered.filter(p => p.status === 'completed')
  const archived  = filtered.filter(p => p.status === 'archived')

  if (authLoading) return null

  return (
    <div className="flex flex-col min-h-screen">
      <HomeHeader
        rightSlot={
          <button
            onClick={handleSignOut}
            className="p-2 text-slate-400 active:text-slate-700 rounded-full active:bg-slate-100"
          >
            <LogOut size={18} />
          </button>
        }
      />

      <div className="px-4 pt-4 space-y-4 pb-6">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Rechercher un chantier…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white border border-slate-200 text-sm font-body text-slate-900 placeholder:text-slate-400 outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-200"
          />
        </div>

        {/* Stats row */}
        {!loading && projects.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <Card padding="sm">
              <p className="text-xs text-slate-400 font-body">Chantiers actifs</p>
              <p className="text-2xl font-bold font-display text-primary-800 leading-tight">
                {projects.filter(p => p.status === 'active').length}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs text-slate-400 font-body">Total projets</p>
              <p className="text-2xl font-bold font-display text-slate-900 leading-tight">
                {projects.length}
              </p>
            </Card>
          </div>
        )}

        {/* Active projects */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 && !search ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="w-20 h-20 bg-primary-50 rounded-3xl flex items-center justify-center">
              <Home size={36} className="text-primary-300" />
            </div>
            <div className="text-center">
              <p className="font-semibold font-display text-slate-700">Aucun chantier</p>
              <p className="text-sm text-slate-400 font-body mt-1">
                Créez votre premier chantier pour commencer.
              </p>
            </div>
            <Button onClick={() => setCreateOpen(true)} icon={<Plus size={16} />}>
              Nouveau chantier
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {active.length > 0 && (
              <>
                <div className="px-1">
                  <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide">
                    En cours ({active.length})
                  </p>
                </div>
                {active.map(project => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    financials={financials[project.id]}
                    onDelete={() => setDeleteTarget(project)}
                    onClick={() => navigate(`/project/${project.id}`)}
                    onStatusChange={(status) => handleStatusChange(project.id, status)}
                  />
                ))}
              </>
            )}

            {completed.length > 0 && (
              <>
                <div className="px-1 pt-2">
                  <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide">
                    Terminés ({completed.length})
                  </p>
                </div>
                {completed.map(project => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    financials={financials[project.id]}
                    onDelete={() => setDeleteTarget(project)}
                    onClick={() => navigate(`/project/${project.id}`)}
                    onStatusChange={(status) => handleStatusChange(project.id, status)}
                  />
                ))}
              </>
            )}

            {archived.length > 0 && (
              <>
                <div className="px-1 pt-2">
                  <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide">
                    Annulés ({archived.length})
                  </p>
                </div>
                {archived.map(project => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    financials={financials[project.id]}
                    onDelete={() => setDeleteTarget(project)}
                    onClick={() => navigate(`/project/${project.id}`)}
                    onStatusChange={(status) => handleStatusChange(project.id, status)}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* FAB */}
      {!loading && (
        <button
          onClick={() => setCreateOpen(true)}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-5 w-14 h-14 bg-primary-800 rounded-full shadow-modal flex items-center justify-center active:scale-95 transition-transform z-20"
        >
          <Plus size={26} className="text-white" />
        </button>
      )}

      {/* Create sheet */}
      <BottomSheet
        open={createOpen}
        onClose={() => { setCreateOpen(false); setFormErrors({}) }}
        title="Nouveau chantier"
        fullHeight
      >
        <form onSubmit={handleCreate} className="px-5 py-4 space-y-4">
          <Input
            label="Nom du chantier"
            placeholder="Ex: Villa Ben Ahmed — Lot 12"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required
            error={formErrors.name}
          />
          <Input
            label="Nom du client"
            placeholder="Ex: M. Ben Ahmed Karim"
            value={form.client_name}
            onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
            required
            error={formErrors.client_name}
          />
          <Input
            label="Email du client (optionnel)"
            type="email"
            placeholder="client@email.com"
            inputMode="email"
            value={form.client_email}
            onChange={e => setForm(f => ({ ...f, client_email: e.target.value }))}
          />
          <Textarea
            label="Notes (optionnel)"
            placeholder="Adresse, remarques…"
            rows={3}
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          />
          <div className="pt-2 pb-safe">
            <Button type="submit" fullWidth size="lg" loading={saving}>
              Créer le chantier
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Delete confirm */}
      <ConfirmSheet
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer le chantier ?"
        message={`Cette action supprimera définitivement "${deleteTarget?.name}" et toutes ses transactions. Cette action est irréversible.`}
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />
    </div>
  )
}

// ── Project card sub-component ────────────────────────────────────

interface ProjectCardProps {
  project:        Project
  financials?:    { income: number; expense: number }
  onClick:        () => void
  onDelete:       () => void
  onStatusChange: (status: Project['status']) => void
}

function ProjectCard({ project, financials, onClick, onDelete, onStatusChange }: ProjectCardProps) {
  const [menuOpen,   setMenuOpen]   = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const navigate = useNavigate()
  const { user, showToast } = useAppStore()

  const income  = financials?.income  ?? 0
  const expense = financials?.expense ?? 0
  const balance = income - expense

  return (
    <>
      <Card pressable padding="none" className="overflow-hidden" onClick={onClick}>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold font-display text-slate-900 leading-tight truncate">
                {project.name}
              </p>
              <p className="text-sm text-slate-500 font-body mt-0.5">{project.client_name}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={e => { e.stopPropagation(); setStatusOpen(true) }}
                className="active:opacity-70 transition-opacity"
              >
                <Badge variant={STATUS_BADGE[project.status]} dot>
                  {STATUS_LABELS[project.status]}
                </Badge>
              </button>
              <button
                onClick={e => { e.stopPropagation(); setMenuOpen(true) }}
                className="p-1.5 text-slate-400 active:text-slate-700 active:bg-slate-100 rounded-full"
              >
                <MoreVertical size={16} />
              </button>
            </div>
          </div>

          {/* Financials */}
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success-500" />
              <span className="text-xs font-body text-slate-500">{formatAmount(income)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-danger-500" />
              <span className="text-xs font-body text-slate-500">{formatAmount(expense)}</span>
            </div>
            <div className="ml-auto">
              <span className={[
                'text-sm font-semibold font-display',
                balance >= 0 ? 'text-success-600' : 'text-danger-600',
              ].join(' ')}>
                {balance >= 0 ? '+' : ''}{formatAmount(balance)}
              </span>
            </div>
          </div>

          {/* Progress */}
          {(income > 0 || expense > 0) && (
            <ProgressBar income={income} expense={expense} className="mt-3" size="sm" />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-t border-slate-100">
          <p className="text-xs text-slate-400 font-body">
            Créé le {new Date(project.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
          <ChevronRight size={14} className="text-slate-300" />
        </div>
      </Card>

      {/* Status picker */}
      <BottomSheet
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        title="Changer le statut"
      >
        <div className="px-5 py-3 space-y-2 pb-safe">
          {(['active', 'completed', 'archived'] as const).map(s => (
            <button
              key={s}
              onClick={() => { setStatusOpen(false); if (s !== project.status) onStatusChange(s) }}
              className={[
                'w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-medium font-body transition-colors',
                s === project.status
                  ? 'bg-slate-100 text-slate-400 cursor-default'
                  : 'active:bg-slate-100 text-slate-800',
              ].join(' ')}
            >
              <Badge variant={STATUS_BADGE[s]} dot>{STATUS_LABELS[s]}</Badge>
              {s === project.status && (
                <span className="ml-auto text-xs text-slate-400">Actuel</span>
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Context menu */}
      <BottomSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={project.name}
      >
        <div className="px-5 py-3 space-y-1 pb-safe">
          <MenuAction
            label="Voir le chantier"
            onClick={() => { setMenuOpen(false); onClick() }}
          />
          <MenuAction
            label="Partager avec le client"
            onClick={() => {
              const settings = user?.settings
              if (settings?.whatsapp_share_enabled) {
                const link = projectsService.getWhatsAppLink(project, project.name, project.client_name)
                window.open(link, '_blank')
              } else {
                const url = projectsService.getClientShareUrl(project)
                navigator.clipboard?.writeText(url)
                showToast('success', 'Lien copié !')
              }
              setMenuOpen(false)
            }}
          />

          <div className="h-px bg-slate-100 my-1" />
          <MenuAction
            label="Supprimer"
            danger
            onClick={() => { setMenuOpen(false); onDelete() }}
          />
        </div>
      </BottomSheet>
    </>
  )
}

function MenuAction({ label, onClick, danger = false }: {
  label: string; onClick: () => void; danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={[
        'w-full text-left px-4 py-3.5 rounded-2xl text-sm font-medium font-body',
        'active:bg-slate-100 transition-colors',
        danger ? 'text-danger-600' : 'text-slate-800',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
