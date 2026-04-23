import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Trash2, Image, TrendingUp, TrendingDown, WifiOff } from 'lucide-react'
import { transactionsService } from '@/services/transactions.service'
import { phasesService } from '@/services/phases.service'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { FinancialSummary, formatAmount } from '@/components/FinancialSummary'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { ProgressControl } from '@/components/ui/ProgressControl'
import { ConfirmSheet } from '@/components/ui/BottomSheet'
import { CardSkeleton } from '@/components/ui/Spinner'
import type { Phase, Transaction } from '@/types'

const CATEGORY_LABELS = {
  ouvrier:     'Ouvrier',
  materiel:    'Matériel',
  gros_oeuvre: 'Gros œuvre',
  menuiserie:  'Menuiserie',
  plomberie:   'Plomberie',
  electricite: 'Électricité',
  carrelage:   'Carrelage',
  peinture:    'Peinture',
  transport:   'Transport',
  honoraires:  'Honoraires',
  equipement:  'Équipements',
  autre:       'Autre',
}

export default function PhaseDetail() {
  const { id: projectId, phaseId } = useParams<{ id: string; phaseId: string }>()
  const navigate = useNavigate()
  const { showToast, transactions, setTransactions, removeTransaction, phases: cachedPhases } = useAppStore()
  useRequireAuth()

  const [loading,      setLoading]      = useState(() => !transactions.some(t => t.phase_id === phaseId))
  const [phase,        setPhase]        = useState<Phase | null>(() => cachedPhases.find(p => p.id === phaseId) ?? null)
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)
  const [deleting,     setDeleting]     = useState(false)
  const [lightbox,     setLightbox]     = useState<string | null>(null)
  const [savingProg,   setSavingProg]   = useState(false)

  useEffect(() => {
    if (!phaseId || !projectId) return
    // Reset state when phaseId changes (React Router reuses the component instance)
    setPhase(cachedPhases.find(p => p.id === phaseId) ?? null)
    if (!transactions.some(t => t.phase_id === phaseId)) setLoading(true)
    loadData()
  }, [phaseId, projectId])

  async function loadData() {
    if (!phaseId || !projectId) return
    try {
      const [phaseData, txs] = await Promise.all([
        phasesService.getById(phaseId),
        transactionsService.getByPhase(phaseId),
      ])
      setPhase(phaseData)
      setTransactions(txs)
    } catch {
      if (transactions.length === 0) {
        showToast('error', 'Impossible de charger cette phase.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleProgressChange(value: number) {
    if (!phase) return
    setSavingProg(true)
    try {
      await phasesService.updateProgress(phase.id, value)
      setPhase(p => p ? { ...p, progress: value } : p)
    } catch {
      showToast('error', 'Impossible de mettre à jour l\'avancement.')
    } finally {
      setSavingProg(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await transactionsService.delete(deleteTarget.id, deleteTarget.photo_url)
      removeTransaction(deleteTarget.id)
      showToast('success', 'Transaction supprimée.')
    } catch {
      showToast('error', 'Impossible de supprimer cette transaction.')
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  const phaseTxs   = transactions.filter(t => t.phase_id === phaseId)
  const income     = phaseTxs.filter(t => t.type === 'income') .reduce((s, t) => s + Number(t.amount), 0)
  const expense    = phaseTxs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

  const incomeList  = phaseTxs.filter(t => t.type === 'income')
  const expenseList = phaseTxs.filter(t => t.type === 'expense')

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title={phase?.name ?? '…'}
        subtitle={phase
          ? phase.type === 'interieur' ? 'Intérieur' : 'Extérieur'
          : undefined}
        showBack
        backTo={`/project/${projectId}`}
      />

      <div className="px-4 pt-4 space-y-4 pb-8">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => <CardSkeleton key={i} />)}
          </div>
        ) : (
          <>
            {/* Avancement */}
            <Card>
              <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide mb-3">
                Avancement de la phase
              </p>
              <ProgressControl
                value={phase?.progress ?? 0}
                onChange={handleProgressChange}
                saving={savingProg}
              />
            </Card>

            {/* Financial summary */}
            <Card>
              <FinancialSummary income={income} expense={expense} />
              {(income > 0 || expense > 0) && (
                <ProgressBar income={income} expense={expense} className="mt-4" showLabels />
              )}
            </Card>

            {/* Income list */}
            {incomeList.length > 0 && (
              <TransactionGroup
                title="Acomptes reçus"
                transactions={incomeList}
                type="income"
                onDelete={setDeleteTarget}
                onPhoto={setLightbox}
              />
            )}

            {/* Expense list */}
            {expenseList.length > 0 && (
              <TransactionGroup
                title="Dépenses"
                transactions={expenseList}
                type="expense"
                onDelete={setDeleteTarget}
                onPhoto={setLightbox}
              />
            )}

            {/* Empty */}
            {phaseTxs.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <p className="text-slate-500 font-body text-sm">Aucune transaction pour cette phase.</p>
                <button
                  onClick={() => navigate(`/project/${projectId}/add?phase=${phaseId}`)}
                  className="text-sm font-medium text-primary-700 font-body"
                >
                  Ajouter la première →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate(`/project/${projectId}/add?phase=${phaseId}`)}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-5 w-14 h-14 bg-primary-800 rounded-full shadow-modal flex items-center justify-center active:scale-95 transition-transform z-20"
      >
        <Plus size={26} className="text-white" />
      </button>

      {/* Delete confirm */}
      <ConfirmSheet
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer la transaction ?"
        message={`Supprimer la transaction de ${deleteTarget ? formatAmount(Number(deleteTarget.amount)) : ''}${deleteTarget?.description ? ` — "${deleteTarget.description}"` : ''} ?`}
        confirmLabel="Supprimer"
        danger
        loading={deleting}
      />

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

// ── Transaction group ──────────────────────────────────────────────

interface TransactionGroupProps {
  title:        string
  transactions: Transaction[]
  type:         'income' | 'expense'
  onDelete:     (t: Transaction) => void
  onPhoto:      (url: string) => void
}

function TransactionGroup({ title, transactions, type, onDelete, onPhoto }: TransactionGroupProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        {type === 'income'
          ? <TrendingUp size={14} className="text-success-600" />
          : <TrendingDown size={14} className="text-danger-600" />}
        <p className="text-xs font-medium font-body text-slate-500 uppercase tracking-wide">
          {title}
        </p>
      </div>
      <Card padding="none" className="divide-y divide-slate-100">
        {transactions.map(t => (
          <TransactionRow
            key={t.id}
            transaction={t}
            onDelete={() => onDelete(t)}
            onPhoto={onPhoto}
          />
        ))}
      </Card>
    </div>
  )
}

function TransactionRow({
  transaction: t,
  onDelete,
  onPhoto,
}: {
  transaction: Transaction
  onDelete:   () => void
  onPhoto:    (url: string) => void
}) {
  const isIncome  = t.type === 'income'
  const isOffline = !t.synced

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {/* Amount pill */}
      <div className={[
        'flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center',
        isIncome ? 'bg-success-50' : 'bg-danger-50',
      ].join(' ')}>
        {isIncome
          ? <TrendingUp  size={16} className="text-success-600" />
          : <TrendingDown size={16} className="text-danger-600" />}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className={[
            'text-sm font-semibold font-display',
            isIncome ? 'text-success-700' : 'text-danger-700',
          ].join(' ')}>
            {isIncome ? '+' : '-'}{formatAmount(Number(t.amount))}
          </p>
          {isOffline && (
            <WifiOff size={12} className="text-warning-500" aria-label="Non synchronisé" />
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {t.category && (
            <Badge variant="slate" className="py-0">
              {CATEGORY_LABELS[t.category]}
            </Badge>
          )}
          {t.description && (
            <p className="text-xs text-slate-500 font-body truncate">{t.description}</p>
          )}
        </div>
        <p className="text-xs text-slate-400 font-body mt-0.5">
          {new Date(t.date).toLocaleDateString('fr-FR', {
            day: '2-digit', month: 'short', year: 'numeric'
          })}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {t.photo_url && (
          <button
            onClick={() => onPhoto(t.photo_url!)}
            className="p-2 rounded-full text-slate-400 active:bg-slate-100"
          >
            <Image size={16} />
          </button>
        )}
        <button
          onClick={onDelete}
          className="p-2 rounded-full text-slate-300 active:text-danger-500 active:bg-danger-50"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  )
}
