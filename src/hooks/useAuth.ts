import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/store/useStore'

export function useAuth() {
  const { setUser, setLoading } = useAppStore()

  useEffect(() => {
    // 1. Vérifier la session immédiatement — débloque le rendu
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        setUser(null)
        setLoading(false)
        return
      }

      // If persisted user already has company data, don't overwrite — works offline
      const existingUser = useAppStore.getState().user
      if (existingUser?.id === session.user.id && existingUser?.company_id) {
        setLoading(false)
      } else {
        setUser({ id: session.user.id, email: session.user.email! })
        setLoading(false)
      }

      // 2. Charger company + settings sans bloquer
      supabase
        .from('companies')
        .select('id, name, logo_url, primary_color, owner_id, created_at, updated_at, company_settings(id, company_id, photos_enabled, whatsapp_share_enabled, updated_at)')
        .eq('owner_id', session.user.id)
        .single()
        .then(({ data: company }) => {
          if (!company) return
          const settings = Array.isArray(company.company_settings)
            ? company.company_settings[0]
            : company.company_settings
          setUser({
            id:         session.user.id,
            email:      session.user.email!,
            company_id: company.id,
            company:    { ...company, company_settings: undefined } as any,
            settings:   settings ?? undefined,
          })
        })
    })

    // 3. Écouter connexion / déconnexion
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null)
        setLoading(false)
      }
      if (event === 'SIGNED_IN' && session?.user) {
        const existingUser = useAppStore.getState().user
        if (!(existingUser?.id === session.user.id && existingUser?.company_id)) {
          setUser({ id: session.user.id, email: session.user.email! })
        }

        // Charger company en arrière-plan
        supabase
          .from('companies')
          .select('id, name, logo_url, primary_color, owner_id, created_at, updated_at, company_settings(id, company_id, photos_enabled, whatsapp_share_enabled, updated_at)')
          .eq('owner_id', session.user.id)
          .single()
          .then(({ data: company }) => {
            if (!company) return
            const settings = Array.isArray(company.company_settings)
              ? company.company_settings[0]
              : company.company_settings
            setUser({
              id:         session.user.id,
              email:      session.user.email!,
              company_id: company.id,
              company:    { ...company, company_settings: undefined } as any,
              settings:   settings ?? undefined,
            })
          })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return { user: useAppStore.getState().user }
}

/** Redirect to /login if not authenticated */
export function useRequireAuth() {
  const { user, loading } = useAppStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login', { replace: true })
    }
  }, [user, loading, navigate])

  return { user, loading }
}
