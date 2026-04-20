import { supabase } from '@/lib/supabase'
import { storageService } from './storage.service'
import { enqueueTransaction, cacheTransactions, getCachedTransactions, getOfflineQueueByPhase } from '@/lib/db'
import { fileToBase64 } from '@/lib/imageCompression'
import { isOfflineError } from '@/lib/networkUtils'
import type { Transaction, CreateTransactionInput } from '@/types'

export const transactionsService = {
  async getByPhase(phaseId: string): Promise<Transaction[]> {
    const [cachedTxs, pending] = await Promise.all([
      getCachedTransactions(phaseId),
      getOfflineQueueByPhase(phaseId),
    ])
    const hasCached = cachedTxs.length > 0 || pending.length > 0

    if (hasCached) {
      // Return cache immediately, refresh in background
      supabase.from('transactions').select('*')
        .eq('phase_id', phaseId).order('date', { ascending: false }).order('created_at', { ascending: false })
        .then(
          async ({ data, error }) => {
            if (!error && data) {
              const fresh = data as Transaction[]
              cacheTransactions(fresh).catch(() => {})
              // Update Zustand if user is still viewing this phase
              const freshPending = await getOfflineQueueByPhase(phaseId)
              const { useAppStore } = await import('@/store/useStore')
              const state = useAppStore.getState()
              if (state.transactions.some(t => t.phase_id === phaseId)) {
                state.setTransactions([...fresh, ...freshPending])
              }
            }
          },
          () => {}
        )
      return [...cachedTxs, ...pending]
    }

    // No cache — wait for network
    try {
      const { data, error } = await supabase
        .from('transactions').select('*')
        .eq('phase_id', phaseId).order('date', { ascending: false }).order('created_at', { ascending: false })
      if (error) throw error
      const txs = (data ?? []) as Transaction[]
      cacheTransactions(txs).catch(() => {})
      return [...txs, ...pending]
    } catch (err) {
      if (isOfflineError(err)) return [...cachedTxs, ...pending]
      throw err
    }
  },

  async getByProject(projectId: string): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('project_id', projectId)
      .order('date', { ascending: false })

    if (error) throw error
    return (data ?? []) as Transaction[]
  },

  async create(
    companyId: string,
    projectId: string,
    input: CreateTransactionInput
  ): Promise<Transaction> {
    const isOnline = navigator.onLine

    // Upload photo if present
    let photo_url: string | null = null
    if (input.photo && isOnline) {
      photo_url = await storageService.uploadReceipt(
        companyId,
        projectId,
        input.photo
      )
    }

    if (!isOnline) {
      // Queue for later sync
      const local_id = crypto.randomUUID()
      const photoBase64 = input.photo ? await fileToBase64(input.photo) : null

      await enqueueTransaction(
        {
          local_id,
          project_id:  projectId,
          phase_id:    input.phase_id,
          company_id:  companyId,
          type:        input.type,
          category:    input.category ?? null,
          amount:      input.amount,
          description: input.description ?? null,
          date:        input.date,
          photo_url:   null,
          synced:      false,
          created_at:  new Date().toISOString(),
        },
        photoBase64
      )

      // Return optimistic local transaction
      return {
        id:          `local_${local_id}`,
        project_id:  projectId,
        phase_id:    input.phase_id,
        company_id:  companyId,
        type:        input.type,
        category:    input.category ?? null,
        amount:      input.amount,
        description: input.description ?? null,
        date:        input.date,
        photo_url:   null,
        local_id,
        synced:      false,
        created_at:  new Date().toISOString(),
      }
    }

    // Online path
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        project_id:  projectId,
        phase_id:    input.phase_id,
        company_id:  companyId,
        type:        input.type,
        category:    input.category || null,
        amount:      input.amount,
        description: input.description?.trim() || null,
        date:        input.date,
        photo_url,
        synced:      true,
      })
      .select()
      .single()

    if (error) throw error
    return data as Transaction
  },

  async delete(transactionId: string, photoUrl?: string | null): Promise<void> {
    if (photoUrl) {
      await storageService.deleteReceipt(photoUrl).catch(() => {/* non-blocking */})
    }
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', transactionId)

    if (error) throw error
  },

  async getById(transactionId: string): Promise<Transaction> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .single()

    if (error) throw error
    return data as Transaction
  },
}
