import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Building2, Lock, AlertCircle } from 'lucide-react'
import { authService } from '@/services/auth.service'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/store/useStore'
import { phoneToEmail, isValidTunisianPhone } from '@/lib/phoneAuth'
import { Button } from '@/components/ui/Button'

type Mode = 'signin' | 'signup'

export default function Login() {
  const navigate  = useNavigate()
  const { user, showToast } = useAppStore()

  const [mode,    setMode]    = useState<Mode>('signin')
  const [loading, setLoading] = useState(false)
  const [showPw,  setShowPw]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const [form, setForm] = useState({ phone: '', password: '', companyName: '' })

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  const set = (field: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm(f => ({ ...f, [field]: e.target.value }))
      setError(null)
    }

  function validate(): string | null {
    if (!isValidTunisianPhone(form.phone))
      return 'Numéro invalide. Ex : 12 345 678'
    if (form.password.length < 8)
      return 'Minimum 8 caractères.'
    if (mode === 'signup' && !form.companyName.trim())
      return "Nom de l'entreprise requis."
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }
    setLoading(true)
    setError(null)
    const email = phoneToEmail(form.phone)
    try {
      if (mode === 'signin') {
        await authService.signIn(email, form.password)
        navigate('/', { replace: true })
      } else {
        const normalized = '+216' + form.phone.replace(/\D/g, '').replace(/^216/, '')
        const checkPromise = supabase
          .from('allowed_phones').select('id').eq('phone', normalized).maybeSingle()
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 5000))
        const { data: allowed, error: checkError } = await Promise.race([
          checkPromise, timeoutPromise,
        ]) as Awaited<typeof checkPromise>
        if (checkError && checkError.code !== 'PGRST116') {
          setError('Erreur de vérification. Réessayez.')
          return
        }
        if (!allowed) {
          setError("Accès non autorisé. Contactez l'administrateur.")
          return
        }
        await authService.signUp(email, form.password, form.companyName)
        showToast('success', 'Compte créé ! Connectez-vous.')
        setMode('signin')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      setError(
        msg.includes('Invalid login') || msg.includes('invalid_credentials')
          ? 'Numéro ou mot de passe incorrect.'
          : msg.includes('already registered')
            ? 'Ce numéro est déjà utilisé.'
            : 'Erreur. Réessayez.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0f172a' }}>

      {/* ── Hero ─────────────────────────────────────────── */}
      <div className="relative flex-shrink-0 px-6 pt-16 pb-12 overflow-hidden">

        {/* Grid texture */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px),' +
              'linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Blue glow */}
        <div className="absolute -top-10 -left-10 w-72 h-72 bg-primary-600 rounded-full opacity-[0.12] blur-3xl pointer-events-none" />

        {/* Icon */}
        <div className="relative mb-7 w-14 h-14 rounded-2xl bg-primary-600 flex items-center justify-center shadow-lg">
          <Building2 size={26} className="text-white" />
          <div className="absolute inset-0 rounded-2xl ring-1 ring-white/10" />
        </div>

        {/* Title */}
        <h1 className="relative font-display font-bold text-white leading-none tracking-tight mb-3"
            style={{ fontSize: 'clamp(2.4rem, 9vw, 3.5rem)' }}>
          Architectes
        </h1>
        <p className="relative font-body text-slate-400 text-[15px] leading-relaxed">
          Gérez vos chantiers.<br />
          <span className="text-slate-500">Suivez vos finances en temps réel.</span>
        </p>
      </div>

      {/* ── Form card ────────────────────────────────────── */}
      <div className="flex-1 bg-white rounded-t-[2rem] px-6 pt-7 pb-8">

        {/* Mode toggle */}
        <div className="flex bg-slate-100 rounded-2xl p-1 mb-7 gap-1">
          {(['signin', 'signup'] as Mode[]).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(null) }}
              className={[
                'flex-1 h-10 rounded-xl text-sm font-medium font-body transition-all duration-200',
                mode === m
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400 active:bg-slate-200/60',
              ].join(' ')}
            >
              {m === 'signin' ? 'Connexion' : 'Inscription'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>

          {mode === 'signup' && (
            <Field label="Nom de l'entreprise">
              <Building2 size={16} className="text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Bureau Architecture Hedi"
                value={form.companyName}
                onChange={set('companyName')}
                autoComplete="organization"
                className="flex-1 min-w-0 bg-transparent outline-none font-body text-slate-900 placeholder:text-slate-400"
                style={{ fontSize: '16px' }}
              />
            </Field>
          )}

          <Field label="Téléphone">
            <div className="flex items-center gap-1.5 shrink-0 pr-3 border-r border-slate-200">
              <span className="text-sm">🇹🇳</span>
              <span className="text-sm font-body text-slate-500 font-medium">+216</span>
            </div>
            <input
              type="tel"
              inputMode="numeric"
              placeholder="12 345 678"
              value={form.phone}
              onChange={set('phone')}
              autoComplete="tel"
              className="flex-1 min-w-0 bg-transparent outline-none font-body text-slate-900 placeholder:text-slate-400"
              style={{ fontSize: '16px' }}
            />
          </Field>

          <Field label="Mot de passe">
            <Lock size={16} className="text-slate-400 shrink-0" />
            <input
              type={showPw ? 'text' : 'password'}
              placeholder={mode === 'signup' ? 'Minimum 8 caractères' : '••••••••'}
              value={form.password}
              onChange={set('password')}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="flex-1 min-w-0 bg-transparent outline-none font-body text-slate-900 placeholder:text-slate-400"
              style={{ fontSize: '16px' }}
            />
            <button
              type="button"
              onClick={() => setShowPw(v => !v)}
              className="text-slate-400 active:text-slate-600 shrink-0 p-1 -mr-1"
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </Field>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-danger-50 border border-danger-100">
              <AlertCircle size={15} className="text-danger-600 shrink-0 mt-0.5" />
              <p className="text-sm text-danger-700 font-body">{error}</p>
            </div>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading} className="mt-1">
            {mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
          </Button>
        </form>

        {/* Credits */}
        <div className="flex flex-col items-center gap-0.5 mt-10 opacity-30">
          <p className="text-[11px] font-body text-slate-500 tracking-wide">
            Développé par <span className="font-semibold">houssem_atiaa</span>
          </p>
          <a href="tel:+21628314312" className="text-[11px] font-body text-slate-500">
            +216 28 314 312
          </a>
        </div>
      </div>

    </div>
  )
}

// ── Field wrapper ──────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium font-body text-slate-700">{label}</label>
      <div className="flex items-center gap-2.5 h-14 px-4 rounded-2xl border border-slate-200 bg-slate-50 focus-within:border-primary-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-100 transition-all duration-150">
        {children}
      </div>
    </div>
  )
}
