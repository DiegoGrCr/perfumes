import { createBrowserClient } from '@supabase/ssr'
import { selectPerfumes } from '@/lib/perfume-query'
import { Perfume } from '@/types/perfume'

const url  = process.env.NEXT_PUBLIC_SUPABASE_URL  ?? ''
const key  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export const supabase = url && key
  ? createBrowserClient(url, key)
  : null

export async function getPerfumes(): Promise<Perfume[]> {
  if (!supabase) return []

  const client = supabase
  const { data, error } = await selectPerfumes(cols => client
    .from('perfumes')
    .select(cols)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false }))

  if (error) { console.error('Error al obtener perfumes:', error); return [] }
  return data ?? []
}
