import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Building2, TrendingUp, TrendingDown, ChevronDown, ChevronUp, Image } from 'lucide-react'
import { phasesService } from '@/services/phases.service'
import { transactionsService } from '@/services/transactions.service'
import { FinancialSummary, formatAmount } from '@/components/FinancialSummary'
import { ProgressBar, LinearProgress } from '@/components/ui/ProgressBar'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import type { Project, Phase, Transaction, CompanyPublic } from '@/types'

export default function ClientView() {
  const { token } = useParams<{ token: string }>()

  const [loading,   setLoading]   = useState(true)
  const [notFound,  setNotFound]  = useState(false)
  const [project,   setProject]   = useState<Project | null>(null)
  const [company,   setCompany]   = useState<CompanyPublic | null>(null)
  const [phases,    setPhases]    = useState<Phase[]>([])
  const [txByPhase, setTxByPhase] = useState<Record<string, Transaction[]>>({})
  const [lightbox,  setLightbox]  = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    loadData()
  }, [token])

  async function loadData() {
    if (!token) return
    try {
      // Appel serveur : retourne project + company (service_role côté API)
      const resp = await fetch(`/api/project/${token}`)
      if (!resp.ok) { setNotFound(true); return }

      const proj: Project = await resp.json()
      if (!proj) { setNotFound(true); return }

      setProject(proj)
      if (proj.companies) setCompany(proj.companies)

      const rawPhases = await phasesService.getByProject(proj.id)
      const enriched  = await phasesService.enrichWithFinancials(rawPhases, proj.id)
      setPhases(enriched)

      const allTx = await transactionsService.getByProject(proj.id)
      const grouped: Record<string, Transaction[]> = {}
      for (const tx of allTx) {
        if (!grouped[tx.phase_id]) grouped[tx.phase_id] = []
        grouped[tx.phase_id].push(tx)
      }
      setTxByPhase(grouped)
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }

  const totalIncome  = phases.reduce((s, p) => s + (p.total_income  ?? 0), 0)
  const totalExpense = phases.reduce((s, p) => s + (p.total_expense ?? 0), 0)
  const interior     = phases.filter(p => p.type === 'interieur')
  const exterior     = phases.filter(p => p.type === 'exterieur')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" label="Chargement du chantier…" />
      </div>
    )
  }

  if (notFound || !project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-8 gap-4">
        <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center">
          <Building2 size={36} className="text-slate-300" />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-bold font-display text-slate-700">Chantier introuvable</h1>
          <p className="text-sm text-slate-400 font-body mt-2">
            Ce lien est invalide ou a expiré. Contactez votre architecte.
          </p>
        </div>
      </div>
    )
  }

  const accentColor = company?.primary_color ?? '#1E40AF'

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Barre accent couleur architecte ── */}
      <div className="h-1" style={{ background: accentColor }} />

      {/* ── Header architecte (comme un en-tête de rapport) ── */}
      <div className="bg-white border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-3">
          {/* Logo */}
          {company?.logo_url ? (
            <img
              src={company.logo_url}
              alt={company.name}
              className="w-11 h-11 rounded-2xl object-contain border border-slate-100 bg-white shrink-0"
            />
          ) : (
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: `${accentColor}18` }}
            >
              <Building2 size={22} style={{ color: accentColor }} />
            </div>
          )}

          {/* Nom + libellé */}
          <div className="min-w-0">
            <p className="text-xs font-body text-slate-400 uppercase tracking-wider">
              Rapport de chantier
            </p>
            <p className="text-sm font-bold font-display text-slate-800 truncate">
              {company?.name ?? 'Bureau d\'architecte'}
            </p>
          </div>

          {/* Date */}
          <p className="ml-auto text-xs font-body text-slate-400 shrink-0">
            {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* ── Header chantier ── */}
      <div className="px-5 pt-5 pb-6" style={{ background: accentColor }}>
        <p className="text-xs font-body font-medium uppercase tracking-wide mb-1"
           style={{ color: `${accentColor}55`, filter: 'brightness(2)' }}>
          Suivi de chantier
        </p>
        <h1 className="text-2xl font-bold font-display text-white leading-tight">
          {project.name}
        </h1>
        <p className="text-white/70 font-body mt-1 text-sm">{project.client_name}</p>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-10">

        {/* Summary card */}
        <Card>
          <FinancialSummary income={totalIncome} expense={totalExpense} label="Vue d'ensemble" />
          {(totalIncome > 0 || totalExpense > 0) && (
            <ProgressBar income={totalIncome} expense={totalExpense} className="mt-4" showLabels />
          )}
        </Card>

        {/* Phases intérieur */}
        {interior.length > 0 && (
          <ClientPhaseSection
            title="Phases Intérieur"
            badge="interior"
            phases={interior}
            txByPhase={txByPhase}
            onPhoto={setLightbox}
          />
        )}

        {/* Phases extérieur */}
        {exterior.length > 0 && (
          <ClientPhaseSection
            title="Phases Extérieur"
            badge="exterior"
            phases={exterior}
            txByPhase={txByPhase}
            onPhoto={setLightbox}
          />
        )}

        {/* Footer rapport */}
        <div className="flex items-center justify-between pt-2 pb-2 border-t border-slate-200">
          <div className="flex items-center gap-2">
            {company?.logo_url ? (
              <img src={company.logo_url} alt="" className="w-5 h-5 rounded object-contain" />
            ) : (
              <Building2 size={14} style={{ color: accentColor }} />
            )}
            <p className="text-xs font-body text-slate-500">{company?.name}</p>
          </div>
          <p className="text-xs text-slate-400 font-body">Vue lecture seule</p>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox}
            alt="Reçu"
            className="max-w-full max-h-full object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  )
}

// ── Client phase section ───────────────────────────────────────────

function ClientPhaseSection({ title, badge, phases, txByPhase, onPhoto }: {
  title:      string
  badge:      'interior' | 'exterior'
  phases:     Phase[]
  txByPhase:  Record<string, Transaction[]>
  onPhoto:    (url: string) => void
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Badge variant={badge}>{title}</Badge>
      </div>
      {phases.map(phase => (
        <ClientPhaseCard
          key={phase.id}
          phase={phase}
          transactions={txByPhase[phase.id] ?? []}
          onPhoto={onPhoto}
        />
      ))}
    </div>
  )
}

function ClientPhaseCard({ phase, transactions, onPhoto }: {
  phase:        Phase
  transactions: Transaction[]
  onPhoto:      (url: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const income  = phase.total_income  ?? 0
  const expense = phase.total_expense ?? 0
  const balance = income - expense
  const hasData = income > 0 || expense > 0

  return (
    <Card padding="none" className="overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full p-4 text-left active:bg-slate-50 transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold font-display text-slate-900 text-sm">{phase.name}</p>
          <div className="flex items-center gap-2 shrink-0">
            <span className={[
              'text-xs font-bold font-display tabular-nums',
              phase.progress === 100 ? 'text-success-600' : 'text-primary-700',
            ].join(' ')}>
              {phase.progress ?? 0}%
            </span>
            {expanded
              ? <ChevronUp size={16} className="text-slate-400" />
              : <ChevronDown size={16} className="text-slate-400" />}
          </div>
        </div>

        {/* Progress bar always visible */}
        <div className="mt-2">
          <LinearProgress
            value={phase.progress ?? 0}
            color={phase.progress === 100 ? 'success' : phase.progress >= 50 ? 'primary' : 'warning'}
            size="sm"
          />
        </div>

        {hasData && (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center gap-4 text-xs font-body text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                {formatAmount(income)}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-danger-500" />
                {formatAmount(expense)}
              </span>
              <span className={[
                'ml-auto font-semibold font-display text-sm',
                balance >= 0 ? 'text-success-600' : 'text-danger-600',
              ].join(' ')}>
                {balance >= 0 ? '+' : ''}{formatAmount(balance)}
              </span>
            </div>
            <ProgressBar income={income} expense={expense} size="sm" />
          </div>
        )}

        {!hasData && (
          <p className="text-xs text-slate-400 font-body mt-1">Aucune transaction</p>
        )}
      </button>

      {expanded && transactions.length > 0 && (
        <div className="border-t border-slate-100 divide-y divide-slate-50">
          {transactions.map(tx => (
            <div key={tx.id} className="flex items-center gap-3 px-4 py-3">
              <div className={[
                'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
                tx.type === 'income' ? 'bg-success-50' : 'bg-danger-50',
              ].join(' ')}>
                {tx.type === 'income'
                  ? <TrendingUp  size={14} className="text-success-600" />
                  : <TrendingDown size={14} className="text-danger-600" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className={[
                  'text-sm font-semibold font-display',
                  tx.type === 'income' ? 'text-success-700' : 'text-danger-700',
                ].join(' ')}>
                  {tx.type === 'income' ? '+' : '-'}{formatAmount(Number(tx.amount))}
                </p>
                {tx.description && (
                  <p className="text-xs text-slate-500 font-body truncate">{tx.description}</p>
                )}
                <p className="text-xs text-slate-400 font-body">
                  {new Date(tx.date).toLocaleDateString('fr-FR', {
                    day: '2-digit', month: 'short', year: 'numeric'
                  })}
                </p>
              </div>
              {tx.photo_url && (
                <button
                  onClick={() => onPhoto(tx.photo_url!)}
                  className="p-1.5 rounded-full text-slate-400 active:bg-slate-100"
                >
                  <Image size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
