/**
 * Dexie (IndexedDB) — offline storage
 * Queued items sync to Supabase when online
 */
import Dexie, { type Table } from 'dexie'
import type { OfflineTransaction, Phase, Transaction } from '@/types'

export interface OfflineQueueItem {
  id?:           number
  local_id:      string
  payload:       OfflineTransaction
  photo_data?:   string | null
  created_at:    string
  retry_count:   number
  error?:        string | null
}

export interface ProjectQueueItem {
  id?:        number
  local_id:   string
  payload: {
    company_id:   string
    name:         string
    client_name:  string
    client_email: string | null
    notes:        string | null
  }
  created_at:  string
  retry_count: number
  error?:      string | null
}

export interface PhaseCacheItem {
  id:         string
  project_id: string
  data:       Phase
  cached_at:  string
}

export interface TransactionCacheItem {
  id:         string
  phase_id:   string
  project_id: string
  data:       Transaction
  cached_at:  string
}

class ArchitectesDB extends Dexie {
  offlineQueue!:      Table<OfflineQueueItem>
  projectsQueue!:     Table<ProjectQueueItem>
  phasesCache!:       Table<PhaseCacheItem>
  transactionsCache!: Table<TransactionCacheItem>

  constructor() {
    super('architectes_v1')
    this.version(1).stores({
      offlineQueue: '++id, local_id, payload.project_id, payload.phase_id, created_at',
    })
    this.version(2).stores({
      offlineQueue:      '++id, local_id, payload.project_id, payload.phase_id, created_at',
      phasesCache:       'id, project_id, cached_at',
      transactionsCache: 'id, phase_id, project_id, cached_at',
    })
    this.version(3).stores({
      offlineQueue:      '++id, local_id, payload.project_id, payload.phase_id, created_at',
      projectsQueue:     '++id, local_id, created_at',
      phasesCache:       'id, project_id, cached_at',
      transactionsCache: 'id, phase_id, project_id, cached_at',
    })
  }
}

export const db = new ArchitectesDB()

// ── Transaction queue helpers ─────────────────────────────────────

export async function enqueueTransaction(
  transaction: OfflineTransaction,
  photoBase64?: string | null
): Promise<void> {
  await db.offlineQueue.add({
    local_id:    transaction.local_id,
    payload:     transaction,
    photo_data:  photoBase64 ?? null,
    created_at:  new Date().toISOString(),
    retry_count: 0,
    error:       null,
  })
}

export async function getPendingItems(): Promise<OfflineQueueItem[]> {
  return db.offlineQueue.toArray()
}

export async function removeQueueItem(id: number): Promise<void> {
  await db.offlineQueue.delete(id)
}

export async function incrementRetry(id: number, error: string): Promise<void> {
  const item = await db.offlineQueue.get(id)
  if (item) {
    await db.offlineQueue.update(id, { retry_count: item.retry_count + 1, error })
  }
}

export async function getQueueCount(): Promise<number> {
  return db.offlineQueue.count()
}

// ── Project queue helpers ─────────────────────────────────────────

export async function enqueueProject(
  local_id: string,
  companyId: string,
  input: { name: string; client_name: string; client_email?: string; notes?: string }
): Promise<void> {
  await db.projectsQueue.add({
    local_id,
    payload: {
      company_id:   companyId,
      name:         input.name.trim(),
      client_name:  input.client_name.trim(),
      client_email: input.client_email?.trim() || null,
      notes:        input.notes?.trim() || null,
    },
    created_at:  new Date().toISOString(),
    retry_count: 0,
    error:       null,
  })
}

export async function getPendingProjects(): Promise<ProjectQueueItem[]> {
  return db.projectsQueue.toArray()
}

export async function removeProjectQueueItem(id: number): Promise<void> {
  await db.projectsQueue.delete(id)
}

export async function incrementProjectRetry(id: number, error: string): Promise<void> {
  const item = await db.projectsQueue.get(id)
  if (item) {
    await db.projectsQueue.update(id, { retry_count: item.retry_count + 1, error })
  }
}

export async function getTotalPendingCount(): Promise<number> {
  const [tx, proj] = await Promise.all([db.offlineQueue.count(), db.projectsQueue.count()])
  return tx + proj
}

// ── Phase cache helpers ───────────────────────────────────────────

export async function cachePhases(phases: Phase[]): Promise<void> {
  await db.phasesCache.bulkPut(phases.map(p => ({
    id:         p.id,
    project_id: p.project_id,
    data:       p,
    cached_at:  new Date().toISOString(),
  })))
}

export async function getCachedPhases(projectId: string): Promise<Phase[]> {
  const items = await db.phasesCache.where('project_id').equals(projectId).toArray()
  return items.sort((a, b) => a.data.order_index - b.data.order_index).map(i => i.data)
}

// ── Transaction cache helpers ─────────────────────────────────────

export async function cacheTransactions(transactions: Transaction[]): Promise<void> {
  await db.transactionsCache.bulkPut(transactions.map(tx => ({
    id:         tx.id,
    phase_id:   tx.phase_id,
    project_id: tx.project_id,
    data:       tx,
    cached_at:  new Date().toISOString(),
  })))
}

export async function getCachedTransactions(phaseId: string): Promise<Transaction[]> {
  const items = await db.transactionsCache.where('phase_id').equals(phaseId).toArray()
  return items.map(i => i.data)
}

// Use toArray().filter() instead of dot-notation index — more reliable on iOS Safari
export async function getOfflineQueueByPhase(phaseId: string): Promise<Transaction[]> {
  const all = await db.offlineQueue.toArray()
  return all
    .filter(item => item.payload.phase_id === phaseId)
    .map(item => ({
      id:          `local_${item.local_id}`,
      project_id:  item.payload.project_id,
      phase_id:    item.payload.phase_id,
      company_id:  item.payload.company_id,
      type:        item.payload.type,
      category:    item.payload.category,
      amount:      item.payload.amount,
      description: item.payload.description,
      date:        item.payload.date,
      photo_url:   null,
      local_id:    item.local_id,
      synced:      false,
      created_at:  item.payload.created_at,
    }))
}

export async function getOfflineQueueByProject(projectId: string): Promise<Transaction[]> {
  const all = await db.offlineQueue.toArray()
  return all
    .filter(item => item.payload.project_id === projectId)
    .map(item => ({
      id:          `local_${item.local_id}`,
      project_id:  item.payload.project_id,
      phase_id:    item.payload.phase_id,
      company_id:  item.payload.company_id,
      type:        item.payload.type,
      category:    item.payload.category,
      amount:      item.payload.amount,
      description: item.payload.description,
      date:        item.payload.date,
      photo_url:   null,
      local_id:    item.local_id,
      synced:      false,
      created_at:  item.payload.created_at,
    }))
}
