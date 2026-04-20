import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Share2, ChevronRight, Building2, Lock, FileDown } from 'lucide-react'
import { pdf } from '@react-pdf/renderer'
import { projectsService } from '@/services/projects.service'
import { phasesService } from '@/services/phases.service'
import { transactionsService } from '@/services/transactions.service'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { FinancialSummary, formatAmount } from '@/components/FinancialSummary'
import { CardSkeleton } from '@/components/ui/Spinner'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { PDFReport } from '@/components/PDFReport'
import type { Phase } from '@/types'

const INTERIOR_LABEL = 'Intérieur'
const EXTERIOR_LABEL = 'Extérieur'

export default function ProjectDetail() {
  const { id }     = useParams<{ id: string }>()
  const navigate   = useNavigate()
  const { user, currentProject, setCurrentProject, phases, setPhases, showToast } = useAppStore()
  useRequireAuth()

  const hasCache = currentProject?.id === id && phases.length > 0 && phases[0]?.project_id === id
  const [loading,      setLoading]     = useState(!hasCache)
  const [shareOpen,    setShareOpen]   = useState(false)
  const [linkCopied,   setLinkCopied]  = useState(false)
  const [exportingPDF, setExportingPDF]= useState(false)

  useEffect(() => {
    if (!id) return
    loadProject()
  }, [id])

  async function loadProject() {
    if (!id) return
    try {
      const [project, rawPhases] = await Promise.all([
        projectsService.getById(id),
        phasesService.getByProject(id),
      ])
      setCurrentProject(project)
      const enriched = await phasesService.enrichWithFinancials(rawPhases, id)
      setPhases(enriched)
    } catch {
      if (!currentProject) {
        showToast('error', 'Impossible de charger ce chantier.')
        navigate('/')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleCopyLink() {
    if (!currentProject) return
    const url = projectsService.getClientShareUrl(currentProject)
    await navigator.clipboard.writeText(url)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
    showToast('success', 'Lien copié dans le presse-papiers !')
  }

  async function handleExportPDF() {
    if (!currentProject) return
    setExportingPDF(true)
    try {
      const allTx = await transactionsService.getByProject(currentProject.id)
      const company = user?.company
        ? { name: user.company.name, logo_url: user.company.logo_url, primary_color: user.company.primary_color }
        : null

      const blob = await pdf(
        <PDFReport
          project={currentProject}
          company={company}
          phases={phases}
          transactions={allTx}
        />
      ).toBlob()

      const url  = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href     = url
      link.download = `Rapport-${currentProject.name}-${currentProject.client_name}.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      showToast('error', 'Erreur lors de la génération du PDF.')
    } finally {
      setExportingPDF(false)
    }
  }

  function handleWhatsApp() {
    if (!currentProject) return
    const link = projectsService.getWhatsAppLink(
      currentProject,
      currentProject.name,
      currentProject.client_name
    )
    window.open(link, '_blank')
  }

  const interior = phases.filter(p => p.type === 'interieur')
  const exterior = phases.filter(p => p.type === 'exterieur')

  const totalIncome  = phases.reduce((s, p) => s + (p.total_income  ?? 0), 0)
  const totalExpense = phases.reduce((s, p) => s + (p.total_expense ?? 0), 0)

  const settings = user?.settings

  if (!currentProject && !loading) return null

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title={currentProject?.name ?? '…'}
        subtitle={currentProject ? `Client : ${currentProject.client_name}` : undefined}
        showBack
        backTo="/"
        rightSlot={
          <div className="flex items-center gap-1">
            <button
              onClick={handleExportPDF}
              disabled={exportingPDF}
              className="p-2 rounded-full text-slate-500 active:bg-slate-100 disabled:opacity-40"
              title="Exporter PDF"
            >
              {exportingPDF
                ? <span className="text-xs font-body text-slate-400">…</span>
                : <FileDown size={20} />}
            </button>
            <button
              onClick={() => setShareOpen(true)}
              className="p-2 rounded-full text-slate-500 active:bg-slate-100"
            >
              <Share2 size={20} />
            </button>
          </div>
        }
      />

      <div className="px-4 pt-4 space-y-4 pb-8">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
          </div>
        ) : (
          <>
            {/* Global summary */}
            <Card>
              <FinancialSummary income={totalIncome} expense={totalExpense} />
              {(totalIncome > 0 || totalExpense > 0) && (
                <ProgressBar
                  income={totalIncome}
                  expense={totalExpense}
                  className="mt-4"
                  showLabels
                />
              )}
            </Card>

            {/* Interior phases */}
            <PhaseSection
              title={INTERIOR_LABEL}
              phases={interior}
              badge="interior"
              projectId={id!}
              navigate={navigate}
            />

            {/* Exterior phases */}
            <PhaseSection
              title={EXTERIOR_LABEL}
              phases={exterior}
              badge="exterior"
              projectId={id!}
              navigate={navigate}
            />

            {/* Add transaction FAB */}
            <button
              onClick={() => navigate(`/project/${id}/add`)}
              className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-5 w-14 h-14 bg-primary-800 rounded-full shadow-modal flex items-center justify-center active:scale-95 transition-transform z-20"
            >
              <Plus size={26} className="text-white" />
            </button>
          </>
        )}
      </div>

      {/* Share sheet */}
      <BottomSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Partager avec le client"
      >
        <div className="px-5 py-4 space-y-4 pb-safe">
          <div className="bg-slate-50 rounded-2xl p-4 space-y-1">
            <p className="text-xs text-slate-400 font-body">Lien de consultation</p>
            <p className="text-sm font-body text-slate-700 break-all font-medium">
              {currentProject && projectsService.getClientShareUrl(currentProject)}
            </p>
          </div>

          <div className="flex items-center gap-2 p-3 bg-primary-50 rounded-2xl">
            <Lock size={14} className="text-primary-600 shrink-0" />
            <p className="text-xs text-primary-700 font-body">
              Lien court · lecture seule · aperçu WhatsApp activé
            </p>
          </div>

          <button
            onClick={handleCopyLink}
            className="w-full h-12 rounded-2xl border border-slate-200 text-sm font-medium font-body text-slate-700 active:bg-slate-50 transition-colors"
          >
            {linkCopied ? '✓ Lien copié !' : 'Copier le lien'}
          </button>

          {settings?.whatsapp_share_enabled !== false && (
            <button
              onClick={handleWhatsApp}
              className="w-full h-12 rounded-2xl bg-[#25D366] text-sm font-medium font-body text-white active:opacity-90 transition-opacity"
            >
              Partager via WhatsApp
            </button>
          )}
        </div>
      </BottomSheet>
    </div>
  )
}

// ── Phase section sub-component ────────────────────────────────────

interface PhaseSectionProps {
  title:     string
  phases:    Phase[]
  badge:     'interior' | 'exterior'
  projectId: string
  navigate:  (path: string) => void
}

function PhaseSection({ title, phases, badge, projectId, navigate }: PhaseSectionProps) {
  if (phases.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-1">
        <Badge variant={badge}>{title}</Badge>
        <span className="text-xs text-slate-400 font-body">{phases.length} phases</span>
      </div>
      <div className="space-y-3">
        {phases.map(phase => (
          <PhaseCard
            key={phase.id}
            phase={phase}
            onClick={() => navigate(`/project/${projectId}/phase/${phase.id}`)}
          />
        ))}
      </div>
    </div>
  )
}

function PhaseCard({ phase, onClick }: { phase: Phase; onClick: () => void }) {
  const income  = phase.total_income  ?? 0
  const expense = phase.total_expense ?? 0
  const balance = income - expense
  const hasData = income > 0 || expense > 0

  return (
    <Card pressable padding="none" onClick={onClick} className="overflow-hidden border border-slate-100">
      <div className="flex-1 px-4 py-3.5">
          {/* Name + progress + chevron */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="font-semibold font-display text-slate-900 text-sm leading-tight flex-1">
              {phase.name}
            </p>
            <span className={[
              'text-sm font-bold font-display tabular-nums shrink-0',
              phase.progress === 100 ? 'text-success-600' : 'text-primary-700',
            ].join(' ')}>
              {phase.progress ?? 0}%
            </span>
            <ChevronRight size={14} className="text-slate-300 shrink-0" />
          </div>

          {/* Financials */}
          {hasData ? (
            <>
              <ProgressBar income={income} expense={expense} size="sm" className="mb-2.5" />
              <div className="flex items-center justify-between text-xs font-body">
                <span className="text-success-600">{formatAmount(income)}</span>
                <span className="text-danger-600">{formatAmount(expense)}</span>
                <span className={['font-semibold font-display', balance >= 0 ? 'text-success-600' : 'text-danger-600'].join(' ')}>
                  {balance >= 0 ? '+' : ''}{formatAmount(balance)}
                </span>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 font-body">Aucune transaction</p>
          )}
      </div>
    </Card>
  )
}
