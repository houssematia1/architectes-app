import { supabase } from '@/lib/supabase'
import { cachePhases, getCachedPhases, db, getOfflineQueueByProject } from '@/lib/db'
import { isOfflineError } from '@/lib/networkUtils'
import type { Phase, PhaseFinancials } from '@/types'

export const phasesService = {
  async getByProject(projectId: string): Promise<Phase[]> {
    const cached = await getCachedPhases(projectId)
    if (cached.length > 0) {
      // Return cache immediately, refresh in background
      supabase.from('phases').select('*')
        .eq('project_id', projectId).order('order_index', { ascending: true })
        .then(
          ({ data, error }) => { if (!error && data) cachePhases(data as Phase[]).catch(() => {}) },
          () => {}
        )
      return cached
    }

    // No cache — wait for network
    try {
      const { data, error } = await supabase
        .from('phases').select('*')
        .eq('project_id', projectId).order('order_index', { ascending: true })
      if (error) throw error
      const phases = (data ?? []) as Phase[]
      cachePhases(phases).catch(() => {})
      return phases
    } catch (err) {
      if (isOfflineError(err)) return []
      throw err
    }
  },

  async getById(phaseId: string): Promise<Phase> {
    const cached = await db.phasesCache.get(phaseId)
    if (cached) {
      // Return cache immediately, refresh in background
      supabase.from('phases').select('*').eq('id', phaseId).single()
        .then(
          ({ data, error }) => { if (!error && data) cachePhases([data as Phase]).catch(() => {}) },
          () => {}
        )
      return cached.data
    }

    // No cache — wait for network
    try {
      const { data, error } = await supabase.from('phases').select('*')
        .eq('id', phaseId).single()
      if (error) throw error
      const phase = data as Phase
      cachePhases([phase]).catch(() => {})
      return phase
    } catch (err) {
      if (isOfflineError(err)) throw new Error('Phase introuvable hors ligne.')
      throw err
    }
  },

  /** Compute financials — always from Dexie cache + offline queue (instant), background refresh */
  async getFinancialsByProject(projectId: string): Promise<Map<string, PhaseFinancials>> {
    const [cachedItems, queued] = await Promise.all([
      db.transactionsCache.where('project_id').equals(projectId).toArray(),
      getOfflineQueueByProject(projectId),
    ])
    const all = [...cachedItems.map(i => i.data), ...queued]

    const buildMap = (txs: { phase_id: string; type: string; amount: number }[]) => {
      const map = new Map<string, PhaseFinancials>()
      for (const tx of txs) {
        const c = map.get(tx.phase_id) ?? {
          phase_id: tx.phase_id, total_income: 0, total_expense: 0, balance: 0, transaction_count: 0,
        }
        if (tx.type === 'income') c.total_income += Number(tx.amount)
        else c.total_expense += Number(tx.amount)
        c.balance = c.total_income - c.total_expense
        c.transaction_count++
        map.set(tx.phase_id, c)
      }
      return map
    }

    if (all.length > 0) {
      // Background refresh — update Dexie cache and Zustand phases
      supabase.from('transactions')
        .select('type, amount, id, phase_id, project_id, company_id, category, description, date, photo_url, local_id, synced, created_at')
        .eq('project_id', projectId)
        .then(
          async ({ data, error }) => {
            if (!error && data) {
              const { cacheTransactions } = await import('@/lib/db')
              await cacheTransactions(data as import('@/types').Transaction[]).catch(() => {})
              const { useAppStore } = await import('@/store/useStore')
              const state = useAppStore.getState()
              if (state.phases.some(p => p.project_id === projectId)) {
                const freshMap = buildMap(data as { phase_id: string; type: string; amount: number }[])
                state.setPhases(state.phases.map(phase => {
                  const f = freshMap.get(phase.id)
                  return f
                    ? { ...phase, total_income: f.total_income, total_expense: f.total_expense, balance: f.balance, transaction_count: f.transaction_count }
                    : phase
                }))
              }
            }
          },
          () => {}
        )
      return buildMap(all)
    }

    // No cache — wait for network
    try {
      const { data, error } = await supabase
        .from('transactions').select('phase_id, type, amount').eq('project_id', projectId)
      if (error) throw error
      return buildMap((data ?? []) as { phase_id: string; type: string; amount: number }[])
    } catch (err) {
      if (isOfflineError(err)) return new Map()
      throw err
    }
  },

  async updateProgress(phaseId: string, progress: number): Promise<void> {
    const value = Math.min(100, Math.max(0, Math.round(progress)))
    const { error } = await supabase
      .from('phases')
      .update({ progress: value })
      .eq('id', phaseId)
    if (error) throw error
  },

  /** Attach computed financials to an array of phases */
  async enrichWithFinancials(phases: Phase[], projectId: string): Promise<Phase[]> {
    const financials = await phasesService.getFinancialsByProject(projectId)

    return phases.map(phase => {
      const f = financials.get(phase.id)
      return {
        ...phase,
        total_income:      f?.total_income      ?? 0,
        total_expense:     f?.total_expense     ?? 0,
        balance:           f?.balance           ?? 0,
        transaction_count: f?.transaction_count ?? 0,
      }
    })
  },
}
