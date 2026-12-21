import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null when the keys are missing: the site then keeps working with localStorage only. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
