import { supabase } from '@/lib/supabase'
import { enqueueProject, getOfflineQueueByProject, db } from '@/lib/db'
import { isOfflineError } from '@/lib/networkUtils'
import type { Project, CreateProjectInput, ProjectFinancials } from '@/types'

/**
 * Generates a short, human-readable URL slug for WhatsApp sharing.
 * "Villa Côte d'Azur" → "villa-cote-dazur-a3f9k2"
 */
function generateShareSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents: é→e, à→a, etc.
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
    || 'chantier'
  const random = crypto.randomUUID().replace(/-/g, '').slice(0, 6)
  return `${base}-${random}`
}

export const projectsService = {
  async getAll(companyId: string): Promise<Project[]> {
    const { useAppStore } = await import('@/store/useStore')
    const cached = useAppStore.getState().projects

    if (cached.length > 0) {
      // Return cache immediately, refresh in background
      supabase.from('projects').select('*')
        .eq('company_id', companyId).order('created_at', { ascending: false })
        .then(
          ({ data, error }) => { if (!error && data) useAppStore.getState().setProjects(data as Project[]) },
          () => {}
        )
      return cached
    }

    // No cache — wait for network (first load)
    try {
      const { data, error } = await supabase.from('projects').select('*')
        .eq('company_id', companyId).order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Project[]
    } catch (err) {
      if (isOfflineError(err)) return []
      throw err
    }
  },

  async getById(projectId: string): Promise<Project> {
    const { useAppStore } = await import('@/store/useStore')
    const cached = useAppStore.getState().projects.find(p => p.id === projectId)

    if (cached) {
      // Return cache immediately, refresh in background
      supabase.from('projects').select('*').eq('id', projectId).single()
        .then(
          ({ data, error }) => { if (!error && data) useAppStore.getState().updateProject(projectId, data as Project) },
          () => {}
        )
      return cached
    }

    // No cache — wait for network
    try {
      const { data, error } = await supabase.from('projects').select('*')
        .eq('id', projectId).single()
      if (error) throw error
      return data as Project
    } catch (err) {
      if (isOfflineError(err)) throw new Error('Chantier introuvable hors ligne.')
      throw err
    }
  },

  async getByClientToken(token: string): Promise<Project | null> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('client_token', token)
      .single()

    if (error) return null
    return data as Project
  },

  async create(companyId: string, input: CreateProjectInput): Promise<Project> {
    const share_slug = generateShareSlug(input.name)
    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          company_id:   companyId,
          name:         input.name.trim(),
          client_name:  input.client_name.trim(),
          client_email: input.client_email?.trim() || null,
          notes:        input.notes?.trim() || null,
          share_slug,
        })
        .select()
        .single()

      if (error) throw error
      return data as Project
    } catch (err) {
      if (isOfflineError(err)) {
        const local_id = crypto.randomUUID()
        await enqueueProject(local_id, companyId, input)
        return {
          id:           `local_${local_id}`,
          company_id:   companyId,
          name:         input.name.trim(),
          client_name:  input.client_name.trim(),
          client_email: input.client_email?.trim() || null,
          notes:        input.notes?.trim() || null,
          client_token: `local_${local_id}`,
          share_slug:   `local-${local_id.slice(0, 8)}`,
          status:       'active',
          created_at:   new Date().toISOString(),
          updated_at:   new Date().toISOString(),
        }
      }
      throw err
    }
  },

  async update(projectId: string, updates: Partial<CreateProjectInput>): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .update({
        ...(updates.name         && { name:         updates.name.trim() }),
        ...(updates.client_name  && { client_name:  updates.client_name.trim() }),
        ...(updates.client_email !== undefined && { client_email: updates.client_email?.trim() || null }),
        ...(updates.notes        !== undefined && { notes:        updates.notes?.trim() || null }),
      })
      .eq('id', projectId)
      .select()
      .single()

    if (error) throw error
    return data as Project
  },

  async updateStatus(projectId: string, status: Project['status']): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .update({ status })
      .eq('id', projectId)

    if (error) throw error
  },

  async delete(projectId: string): Promise<void> {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId)

    if (error) throw error
  },

  // Always compute from Dexie cache + offline queue — instant, no network wait
  async getFinancials(projectId: string): Promise<ProjectFinancials> {
    const [cached, queued] = await Promise.all([
      db.transactionsCache.where('project_id').equals(projectId).toArray(),
      getOfflineQueueByProject(projectId),
    ])
    const all = [...cached.map(i => i.data), ...queued]
    const total_income  = all.filter(t => t.type === 'income') .reduce((s, t) => s + Number(t.amount), 0)
    const total_expense = all.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

    // Background refresh from network to keep cache fresh
    supabase.from('transactions').select('type, amount, id, phase_id, project_id, company_id, category, description, date, photo_url, local_id, synced, created_at')
      .eq('project_id', projectId)
      .then(
        ({ data, error }) => {
          if (!error && data) {
            import('@/lib/db').then(
              ({ cacheTransactions }) => cacheTransactions(data as import('@/types').Transaction[]).catch(() => {}),
              () => {}
            )
          }
        },
        () => {}
      )

    return { total_income, total_expense, balance: total_income - total_expense }
  },

  getClientShareUrl(project: { client_token: string; share_slug: string | null }): string {
    // Always use window.location.origin — VITE_APP_URL is localhost in production build
    const base = window.location.origin
    if (project.share_slug && !project.share_slug.startsWith('local-')) {
      return `${base}/s/${project.share_slug}`
    }
    return `${base}/client/${project.client_token}`
  },

  getWhatsAppLink(project: { client_token: string; share_slug: string | null }, projectName: string, clientName: string): string {
    const url = projectsService.getClientShareUrl(project)
    // URL seul sur sa propre ligne — WhatsApp le reconnaît comme lien cliquable
    const msg = encodeURIComponent(`Bonjour ${clientName}, voici le suivi de votre chantier *${projectName}* :\n${url}`)
    return `https://wa.me/?text=${msg}`
  },
}
