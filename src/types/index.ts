// ============================================================
// Core domain types matching Supabase schema
// ============================================================

export interface Company {
  id: string
  name: string
  logo_url: string | null
  primary_color: string
  owner_id: string
  created_at: string
  updated_at: string
}

export interface CompanySettings {
  id: string
  company_id: string
  photos_enabled: boolean
  whatsapp_share_enabled: boolean
  updated_at: string
}

export type ProjectStatus = 'active' | 'completed' | 'archived'

export interface CompanyPublic {
  name: string
  logo_url: string | null
  primary_color: string
}

export interface Project {
  id: string
  company_id: string
  name: string
  client_name: string
  client_email: string | null
  client_token: string
  share_slug: string | null
  status: ProjectStatus
  notes: string | null
  created_at: string
  updated_at: string
  // from join (only in client view via /api/project/:token)
  companies?: CompanyPublic | null
  // computed (from joined queries)
  phases?: Phase[]
  total_income?: number
  total_expense?: number
  balance?: number
}

export type PhaseType = 'interieur' | 'exterieur'

export interface Phase {
  id: string
  project_id: string
  company_id: string
  name: string
  type: PhaseType
  order_index: number
  progress: number        // 0–100
  created_at: string
  // computed
  total_income?: number
  total_expense?: number
  balance?: number
  transaction_count?: number
}

export type TransactionType     = 'income' | 'expense'
export type TransactionCategory =
  | 'ouvrier'
  | 'materiel'
  | 'gros_oeuvre'
  | 'menuiserie'
  | 'plomberie'
  | 'electricite'
  | 'carrelage'
  | 'peinture'
  | 'transport'
  | 'honoraires'
  | 'equipement'
  | 'autre'

export interface Transaction {
  id: string
  project_id: string
  phase_id: string
  company_id: string
  type: TransactionType
  category: TransactionCategory | null
  amount: number
  description: string | null
  date: string
  photo_url: string | null
  local_id: string | null
  synced: boolean
  created_at: string
}

// ============================================================
// Form types
// ============================================================

export interface CreateProjectInput {
  name: string
  client_name: string
  client_email?: string
  notes?: string
}

export interface CreateTransactionInput {
  phase_id: string
  type: TransactionType
  category?: TransactionCategory
  amount: number
  description?: string
  date: string
  photo?: File | null
}

// ============================================================
// Financial aggregation
// ============================================================

export interface PhaseFinancials {
  phase_id: string
  total_income: number
  total_expense: number
  balance: number
  transaction_count: number
}

export interface ProjectFinancials {
  total_income: number
  total_expense: number
  balance: number
}

// ============================================================
// Offline sync
// ============================================================

export interface OfflineTransaction extends Omit<Transaction, 'id' | 'created_at'> {
  local_id: string
  offline_photo?: Blob | null
  created_at: string
}

// ============================================================
// Auth
// ============================================================

export interface AuthUser {
  id: string
  email: string
  company_id?: string
  company?: Company
  settings?: CompanySettings
}

// ============================================================
// Navigation
// ============================================================

export type NavRoute =
  | '/'
  | '/login'
  | `/project/${string}`
  | `/project/${string}/phase/${string}`
  | `/project/${string}/add`
  | `/client/${string}`
