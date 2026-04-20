import { supabase } from '@/lib/supabase'
import type { Company, CompanySettings, AuthUser } from '@/types'

export const authService = {
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  async signUp(email: string, password: string, companyName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { company_name: companyName } },
    })
    if (error) throw error
    return data
  },

  async signOut() {
    // Always clear local session even if the network call fails
    try {
      await supabase.auth.signOut()
    } catch {
      // Ignore network errors — local session will be cleared below
    }
    // Force-clear local Supabase session
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  },

  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return data.session
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return null

    // Load company
    const { data: company } = await supabase
      .from('companies')
      .select('*')
      .eq('owner_id', user.id)
      .single()

    if (!company) return { id: user.id, email: user.email! }

    // Load settings
    const { data: settings } = await supabase
      .from('company_settings')
      .select('*')
      .eq('company_id', company.id)
      .single()

    return {
      id:         user.id,
      email:      user.email!,
      company_id: company.id,
      company:    company as Company,
      settings:   settings as CompanySettings ?? undefined,
    }
  },

  onAuthStateChange(callback: (user: AuthUser | null) => void) {
    return supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const user = await authService.getCurrentUser()
        callback(user)
      } else {
        callback(null)
      }
    })
  },

  async updateCompany(companyId: string, updates: Partial<Company>) {
    const { data, error } = await supabase
      .from('companies')
      .update(updates)
      .eq('id', companyId)
      .select()
      .single()
    if (error) throw error
    return data as Company
  },

  async updateSettings(companyId: string, updates: Partial<CompanySettings>) {
    const { data, error } = await supabase
      .from('company_settings')
      .update(updates)
      .eq('company_id', companyId)
      .select()
      .single()
    if (error) throw error
    return data as CompanySettings
  },

  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${import.meta.env.VITE_APP_URL}/reset-password`,
    })
    if (error) throw error
  },
}
