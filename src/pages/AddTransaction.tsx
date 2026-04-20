import { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Banknote } from 'lucide-react'
import { transactionsService } from '@/services/transactions.service'
import { phasesService } from '@/services/phases.service'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { PhotoCapture } from '@/components/PhotoCapture'
import type { TransactionType, TransactionCategory } from '@/types'

export default function AddTransaction() {
  const { id: projectId } = useParams<{ id: string }>()
  const [searchParams]    = useSearchParams()
  const navigate          = useNavigate()
  const { user, phases, addTransaction, showToast } = useAppStore()
  useRequireAuth()

  const defaultPhaseId = searchParams.get('phase') ?? ''

  const [saving,   setSaving]   = useState(false)
  const [success,  setSuccess]  = useState(false)

  const [form, setForm] = useState({
    type:        'expense' as TransactionType,
    phase_id:    defaultPhaseId,
    category:    '' as TransactionCategory | '',
    amount:      '',
    description: '',
    date:        new Date().toISOString().split('T')[0],
  })
  const [photo,    setPhoto]    = useState<File | null>(null)
  const [preview,  setPreview]  = useState<string | null>(null)
  const [errors,   setErrors]   = useState<Record<string, string>>({})

  // Load phases if not in store
  useEffect(() => {
    if (!projectId || phases.length > 0) return
    phasesService.getByProject(projectId).then(data => {
      useAppStore.setState({ phases: data })
    })
  }, [projectId])

  // Auto-select first phase if only one
  useEffect(() => {
    if (!form.phase_id && phases.length === 1) {
      setForm(f => ({ ...f, phase_id: phases[0].id }))
    }
  }, [phases])

  function validate() {
    const errs: Record<string, string> = {}
    if (!form.phase_id)           errs.phase_id = 'Sélectionnez une phase.'
    if (!form.amount || Number(form.amount) <= 0) errs.amount = 'Montant invalide.'
    if (!form.date)               errs.date     = 'Date requise.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate() || !user?.company_id || !projectId) return

    setSaving(true)
    try {
      const tx = await transactionsService.create(
        user.company_id,
        projectId,
        {
          phase_id:    form.phase_id,
          type:        form.type,
          category:    (form.category as TransactionCategory) || undefined,
          amount:      Number(form.amount),
          description: form.description || undefined,
          date:        form.date,
          photo:       photo,
        }
      )
      addTransaction(tx)

      setSuccess(true)
      setTimeout(() => {
        navigate(`/project/${projectId}/phase/${form.phase_id}`)
      }, 1200)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de l\'enregistrement.'
      showToast('error', msg)
    } finally {
      setSaving(false)
    }
  }

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm(f => ({ ...f, [field]: e.target.value }))
      if (errors[field]) setErrors(e => ({ ...e, [field]: '' }))
    }

  const photosEnabled = user?.settings?.photos_enabled !== false

  // ── Success state ──────────────────────────────────────────────

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-white px-8">
        <div className="w-20 h-20 bg-success-50 rounded-full flex items-center justify-center">
          <CheckCircle2 size={44} className="text-success-500" />
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold font-display text-slate-900">Transaction enregistrée !</h2>
          <p className="text-sm text-slate-400 font-body mt-2">Redirection en cours…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Header title="Ajouter une transaction" showBack />

      <form onSubmit={handleSubmit} className="px-4 pt-4 space-y-4 pb-10">

        {/* Type toggle */}
        <div className="bg-white rounded-3xl shadow-card p-1.5 flex gap-1.5">
          {(['expense', 'income'] as TransactionType[]).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setForm(f => ({ ...f, type: t }))}
              className={[
                'flex-1 h-11 rounded-2xl text-sm font-medium font-body transition-all',
                form.type === t
                  ? t === 'expense'
                    ? 'bg-danger-600 text-white shadow-sm'
                    : 'bg-success-600 text-white shadow-sm'
                  : 'text-slate-500 active:bg-slate-50',
              ].join(' ')}
            >
              {t === 'expense' ? '− Dépense' : '+ Acompte'}
            </button>
          ))}
        </div>

        {/* Phase selector */}
        <Select
          label="Phase"
          value={form.phase_id}
          onChange={set('phase_id')}
          required
          error={errors.phase_id}
        >
          <option value="">Sélectionner une phase…</option>
          <optgroup label="Intérieur">
            {phases.filter(p => p.type === 'interieur').map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
          <optgroup label="Extérieur">
            {phases.filter(p => p.type === 'exterieur').map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
        </Select>

        {/* Amount */}
        <Input
          label="Montant"
          type="number"
          inputMode="decimal"
          placeholder="0"
          min="1"
          step="0.01"
          value={form.amount}
          onChange={set('amount')}
          required
          error={errors.amount}
          prefix={<Banknote size={16} />}
          suffix={<span className="text-sm font-body text-slate-400">TND</span>}
        />

        {/* Category (expenses only) */}
        {form.type === 'expense' && (
          <Select
            label="Catégorie"
            value={form.category}
            onChange={set('category')}
          >
            <option value="">Sans catégorie</option>
            <option value="ouvrier">👷 Ouvrier / Main d'œuvre</option>
            <option value="materiel">🧱 Matériel / Fournitures</option>
            <option value="gros_oeuvre">🏗️ Gros œuvre / Béton</option>
            <option value="menuiserie">🪵 Menuiserie (bois / alu)</option>
            <option value="plomberie">🔧 Plomberie / Sanitaires</option>
            <option value="electricite">⚡ Électricité</option>
            <option value="carrelage">🪟 Carrelage / Revêtement</option>
            <option value="peinture">🎨 Peinture / Enduit</option>
            <option value="transport">🚚 Transport / Livraison</option>
            <option value="honoraires">📐 Honoraires / Bureau d'études</option>
            <option value="equipement">⚙️ Équipements</option>
            <option value="autre">📦 Autre</option>
          </Select>
        )}

        {/* Date */}
        <Input
          label="Date"
          type="date"
          value={form.date}
          onChange={set('date')}
          required
          error={errors.date}
          max={new Date().toISOString().split('T')[0]}
        />

        {/* Description */}
        <Textarea
          label="Description (optionnel)"
          placeholder="Ex: Achat ciment 200 sacs, acompte M. Tani…"
          rows={2}
          value={form.description}
          onChange={set('description')}
        />

        {/* Photo */}
        {photosEnabled && (
          <PhotoCapture
            onCapture={(file, previewUrl) => { setPhoto(file); setPreview(previewUrl) }}
            onRemove={() => { setPhoto(null); setPreview(null) }}
            preview={preview}
          />
        )}

        {/* Submit */}
        <div className="pt-2">
          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={saving}
            variant={form.type === 'expense' ? 'danger' : 'success'}
          >
            {form.type === 'expense' ? 'Enregistrer la dépense' : 'Enregistrer l\'acompte'}
          </Button>
        </div>

        <div className="pb-safe" />
      </form>
    </div>
  )
}
