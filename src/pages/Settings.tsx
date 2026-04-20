import { useRef, useState } from 'react'
import { LogOut, Camera, Share2, Building2, Pencil, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { authService } from '@/services/auth.service'
import { supabase } from '@/lib/supabase'
import { compressImage } from '@/lib/imageCompression'
import { useAppStore } from '@/store/useStore'
import { useRequireAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { Card } from '@/components/ui/Card'
import { ConfirmSheet } from '@/components/ui/BottomSheet'

export default function Settings() {
  const navigate = useNavigate()
  const { user, updateSettings, updateCompany, showToast } = useAppStore()
  useRequireAuth()

  const [signoutConfirm, setSignoutConfirm] = useState(false)
  const [uploadingLogo,  setUploadingLogo]  = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const settings = user?.settings
  const company  = user?.company

  async function handleSignOut() {
    await authService.signOut()
    navigate('/login', { replace: true })
  }

  async function toggleSetting(key: 'photos_enabled' | 'whatsapp_share_enabled') {
    if (!settings || !company) return
    const newValue = !settings[key]
    updateSettings({ [key]: newValue })
    try {
      await authService.updateSettings(company.id, { [key]: newValue })
      showToast('success', 'Réglage mis à jour.')
    } catch {
      updateSettings({ [key]: settings[key] })
      showToast('error', 'Impossible de mettre à jour le réglage.')
    }
  }

  async function handleLogoUpload(file: File | null | undefined) {
    if (!file || !company) return
    setUploadingLogo(true)
    try {
      // Compress logo (petite taille suffisante)
      const { file: compressed } = await compressImage(file)

      const path = `${company.id}/logo.jpg`

      // Supprimer l'ancien logo
      await supabase.storage.from('logos').remove([path]).catch(() => {})

      // Uploader le nouveau
      const { error: uploadError } = await supabase.storage
        .from('logos')
        .upload(path, compressed, {
          contentType: 'image/jpeg',
          upsert: true,
        })
      if (uploadError) throw uploadError

      // Récupérer l'URL publique avec cache-buster
      const { data } = supabase.storage.from('logos').getPublicUrl(path)
      const logo_url = `${data.publicUrl}?t=${Date.now()}`

      // Mettre à jour en base
      await authService.updateCompany(company.id, { logo_url })
      updateCompany({ logo_url })
      showToast('success', 'Logo mis à jour !')
    } catch {
      showToast('error', 'Impossible d\'uploader le logo.')
    } finally {
      setUploadingLogo(false)
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  const color = company?.primary_color ?? '#1E40AF'

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Header title="Réglages" />

      <div className="px-4 pt-4 space-y-5 pb-10">

        {/* Branding */}
        <div>
          <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide px-1 mb-2">
            Identité visuelle
          </p>
          <Card>
            <div className="flex items-center gap-4">
              {/* Logo upload */}
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: color + '18' }}
                >
                  {uploadingLogo ? (
                    <Loader2 size={24} className="animate-spin" style={{ color }} />
                  ) : company?.logo_url ? (
                    <img
                      src={company.logo_url}
                      alt="Logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-bold font-display" style={{ color }}>
                      {company?.name?.charAt(0).toUpperCase() ?? 'A'}
                    </span>
                  )}
                </div>

                {/* Edit button overlay */}
                <label className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-800 rounded-full flex items-center justify-center cursor-pointer shadow-sm active:bg-primary-900">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={e => handleLogoUpload(e.target.files?.[0])}
                  />
                  <Pencil size={11} className="text-white" />
                </label>
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-semibold font-display text-slate-900">{company?.name ?? '—'}</p>
                <p className="text-sm text-slate-400 font-body truncate">{user?.email}</p>
                <button
                  onClick={() => logoInputRef.current?.click()}
                  className="text-xs font-medium font-body text-primary-700 mt-1 active:underline"
                >
                  {company?.logo_url ? 'Changer le logo' : 'Ajouter un logo'}
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* Feature flags */}
        <div>
          <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide px-1 mb-2">
            Fonctionnalités
          </p>
          <Card padding="none" className="divide-y divide-slate-100">
            <ToggleRow
              icon={<Camera size={18} className="text-primary-600" />}
              label="Photos de reçus"
              description="Capturer et attacher des photos aux transactions"
              checked={settings?.photos_enabled ?? true}
              onChange={() => toggleSetting('photos_enabled')}
            />
            <ToggleRow
              icon={<Share2 size={18} className="text-success-600" />}
              label="Partage WhatsApp"
              description="Partager le suivi avec le client via WhatsApp"
              checked={settings?.whatsapp_share_enabled ?? true}
              onChange={() => toggleSetting('whatsapp_share_enabled')}
            />
          </Card>
        </div>

        {/* App info */}
        <div>
          <p className="text-xs font-medium font-body text-slate-400 uppercase tracking-wide px-1 mb-2">
            Application
          </p>
          <Card padding="none" className="divide-y divide-slate-100">
            <div className="flex items-center justify-between px-4 py-3.5">
              <p className="text-sm font-body text-slate-700">Version</p>
              <p className="text-sm font-body text-slate-400">1.0.0</p>
            </div>
            <div className="flex items-center justify-between px-4 py-3.5">
              <p className="text-sm font-body text-slate-700">Plateforme</p>
              <p className="text-sm font-body text-slate-400">PWA</p>
            </div>
          </Card>
        </div>

        {/* Sign out */}
        <button
          onClick={() => setSignoutConfirm(true)}
          className="w-full flex items-center gap-3 px-4 py-3.5 bg-white rounded-2xl shadow-card text-danger-600 active:bg-danger-50 transition-colors"
        >
          <LogOut size={18} />
          <span className="text-sm font-medium font-body">Se déconnecter</span>
        </button>
      </div>

      <ConfirmSheet
        open={signoutConfirm}
        onClose={() => setSignoutConfirm(false)}
        onConfirm={handleSignOut}
        title="Se déconnecter ?"
        message="Vous serez redirigé vers la page de connexion. Vos données sont sauvegardées."
        confirmLabel="Se déconnecter"
        danger
      />
    </div>
  )
}

// ── Toggle row ─────────────────────────────────────────────────────

function ToggleRow({ icon, label, description, checked, onChange }: {
  icon:        React.ReactNode
  label:       string
  description: string
  checked:     boolean
  onChange:    () => void
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium font-body text-slate-800">{label}</p>
        <p className="text-xs text-slate-400 font-body">{description}</p>
      </div>
      <button
        onClick={onChange}
        className={[
          'relative w-12 h-6 rounded-full transition-colors duration-200 shrink-0',
          checked ? 'bg-primary-700' : 'bg-slate-200',
        ].join(' ')}
        role="switch"
        aria-checked={checked}
      >
        <span className={[
          'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200',
          checked ? 'translate-x-6' : 'translate-x-0.5',
        ].join(' ')} />
      </button>
    </div>
  )
}
