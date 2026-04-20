import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Spinner } from '@/components/ui/Spinner'
import { supabase } from '@/lib/supabase'

/**
 * Fallback pour les navigateurs avec Service Worker actif.
 * Le SW intercepte /s/:slug et sert index.html au lieu de la serverless function.
 * Ce composant résout le slug via Supabase et redirige vers /client/:token.
 */
export default function SlugRedirect() {
  const { slug } = useParams<{ slug: string }>()
  const navigate  = useNavigate()

  useEffect(() => {
    if (!slug) { navigate('/', { replace: true }); return }
    resolve()
  }, [slug])

  async function resolve() {
    try {
      const { data } = await supabase
        .from('projects')
        .select('client_token')
        .eq('share_slug', slug)
        .single()

      if (data?.client_token) {
        navigate(`/client/${data.client_token}`, { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch {
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size="lg" label="Chargement du chantier…" />
    </div>
  )
}
