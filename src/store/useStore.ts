import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  AuthUser, Project, Phase, Transaction,
  CompanySettings, Company,
} from '@/types'

interface Toast {
  id:      string
  type:    'success' | 'error' | 'info'
  message: string
}

interface AppState {
  // Auth
  user:     AuthUser | null
  loading:  boolean

  // Data
  projects:     Project[]
  currentProject: Project | null
  phases:       Phase[]
  transactions: Transaction[]

  // UI
  toasts:       Toast[]

  // Actions — Auth
  setUser:    (user: AuthUser | null) => void
  setLoading: (loading: boolean) => void

  // Actions — Data
  setProjects:        (projects: Project[]) => void
  addProject:         (project: Project) => void
  updateProject:      (id: string, updates: Partial<Project>) => void
  removeProject:      (id: string) => void
  setCurrentProject:  (project: Project | null) => void

  setPhases:          (phases: Phase[]) => void
  setTransactions:    (transactions: Transaction[]) => void
  addTransaction:     (transaction: Transaction) => void
  removeTransaction:  (id: string) => void

  updateCompany:      (updates: Partial<Company>) => void
  updateSettings:     (updates: Partial<CompanySettings>) => void

  // Actions — UI
  showToast:    (type: Toast['type'], message: string) => void
  dismissToast: (id: string) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Initial state
      user:           null,
      loading:        true,
      projects:       [],
      currentProject: null,
      phases:         [],
      transactions:   [],
      toasts:         [],

      // Auth
      setUser:    (user)    => set({ user }),
      setLoading: (loading) => set({ loading }),

      // Projects
      setProjects:   (projects)  => set({ projects }),
      addProject:    (project)   => set(s => ({ projects: [project, ...s.projects] })),
      updateProject: (id, updates) =>
        set(s => ({
          projects:       s.projects.map(p => p.id === id ? { ...p, ...updates } : p),
          currentProject: s.currentProject?.id === id
            ? { ...s.currentProject, ...updates }
            : s.currentProject,
        })),
      removeProject: (id) =>
        set(s => ({ projects: s.projects.filter(p => p.id !== id) })),
      setCurrentProject: (project) => set({ currentProject: project }),

      // Phases
      setPhases:    (phases) => set({ phases }),

      // Transactions
      setTransactions:   (transactions) => set({ transactions }),
      addTransaction:    (transaction)  =>
        set(s => ({ transactions: [transaction, ...s.transactions] })),
      removeTransaction: (id) =>
        set(s => ({ transactions: s.transactions.filter(t => t.id !== id) })),

      // Company / Settings
      updateCompany: (updates) =>
        set(s => s.user
          ? { user: { ...s.user, company: s.user.company ? { ...s.user.company, ...updates } : undefined } }
          : {}
        ),
      updateSettings: (updates) =>
        set(s => s.user
          ? { user: { ...s.user, settings: s.user.settings ? { ...s.user.settings, ...updates } : undefined } }
          : {}
        ),

      // Toasts
      showToast: (type, message) => {
        const id = crypto.randomUUID()
        set(s => ({ toasts: [...s.toasts, { id, type, message }] }))
        setTimeout(() => {
          set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
        }, 3500)
      },
      dismissToast: (id) =>
        set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
    }),
    {
      name:    'architectes_store',
      partialize: (state) => ({
        user:         state.user,
        projects:     state.projects,
        phases:       state.phases,
        transactions: state.transactions,
      }),
    }
  )
)
