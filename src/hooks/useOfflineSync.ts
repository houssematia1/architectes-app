/**
 * Offline sync hook
 * Watches online/offline events and syncs queued transactions to Supabase
 */
import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { storageService } from '@/services/storage.service'
import {
  getPendingItems,
  removeQueueItem,
  incrementRetry,
  getPendingProjects,
  removeProjectQueueItem,
  incrementProjectRetry,
  getTotalPendingCount,
} from '@/lib/db'
import { base64ToFile } from '@/lib/imageCompression'
import { useAppStore } from '@/store/useStore'
import type { Transaction } from '@/types'

const MAX_RETRY = 5

export function useOfflineSync() {
  const [isOnline,    setIsOnline]    = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)
  const [syncing,      setSyncing]    = useState(false)
  const syncRef = useRef(false)

  // Track online/offline
  // iOS PWA: online/offline events are unreliable, so we also poll every 30s
  useEffect(() => {
    const onOnline  = () => { setIsOnline(true);  triggerSync() }
    const onOffline = () => setIsOnline(false)

    window.addEventListener('online',  onOnline)
    window.addEventListener('offline', onOffline)

    // Check on mount
    getTotalPendingCount().then(setPendingCount)

    // Poll for pending items — catches iOS cases where online event never fires
    const poll = setInterval(async () => {
      const count = await getTotalPendingCount()
      setPendingCount(count)
      if (count > 0) triggerSync()
    }, 30_000)

    return () => {
      window.removeEventListener('online',  onOnline)
      window.removeEventListener('offline', onOffline)
      clearInterval(poll)
    }
  }, [])

  async function triggerSync() {
    if (syncRef.current) return
    syncRef.current = true
    setSyncing(true)

    try {
      // ── Sync queued projects ──────────────────────────────────────
      const projects = await getPendingProjects()
      for (const item of projects) {
        if (item.retry_count >= MAX_RETRY) continue
        try {
          const { data: syncedProject, error } = await supabase
            .from('projects')
            .insert(item.payload)
            .select()
            .single()

          if (error) throw error

          await removeProjectQueueItem(item.id!)

          const { removeProject, addProject } = useAppStore.getState()
          removeProject(`local_${item.local_id}`)
          addProject(syncedProject as import('@/types').Project)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Erreur inconnue'
          await incrementProjectRetry(item.id!, msg)
        }
      }

      // ── Sync queued transactions ──────────────────────────────────
      const items = await getPendingItems()
      for (const item of items) {
        if (item.retry_count >= MAX_RETRY) continue

        try {
          const tx = item.payload
          let photo_url: string | null = null

          if (item.photo_data) {
            const file = base64ToFile(item.photo_data, `receipt_${item.local_id}.jpg`)
            photo_url = await storageService.uploadReceipt(tx.company_id, tx.project_id, file)
          }

          const { data: syncedData, error } = await supabase
            .from('transactions')
            .insert({
              project_id:  tx.project_id,
              phase_id:    tx.phase_id,
              company_id:  tx.company_id,
              type:        tx.type,
              category:    tx.category,
              amount:      tx.amount,
              description: tx.description,
              date:        tx.date,
              photo_url,
              local_id:    tx.local_id,
              synced:      true,
            })
            .select()
            .single()

          if (error) throw error

          await removeQueueItem(item.id!)

          const { removeTransaction, addTransaction } = useAppStore.getState()
          removeTransaction(`local_${item.local_id}`)
          addTransaction(syncedData as Transaction)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Erreur inconnue'
          await incrementRetry(item.id!, msg)
        }
      }
    } finally {
      const count = await getTotalPendingCount()
      setPendingCount(count)
      setSyncing(false)
      syncRef.current = false
    }
  }

  return { isOnline, pendingCount, syncing, triggerSync }
}
