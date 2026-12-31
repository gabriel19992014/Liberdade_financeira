import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null | undefined

export function getSupabaseServerClient(): SupabaseClient | null {
  if (cachedClient !== undefined) {
    return cachedClient
  }

  const url = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

  if (!url || !serviceRoleKey) {
    if (process.env.NODE_ENV === 'production') {
      const missingVariables = [
        !url && 'SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)',
        !serviceRoleKey && 'SUPABASE_SERVICE_ROLE_KEY'
      ].filter(Boolean)

      const message = `Supabase configuration is missing: ${missingVariables.join(', ')}`
      console.error(message)
      throw new Error(message)
    }

    cachedClient = null
    return null
  }

  cachedClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })

  return cachedClient
}
