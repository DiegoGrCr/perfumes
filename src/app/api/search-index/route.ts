import { createClient } from '@supabase/supabase-js'
import type { SearchablePerfume } from '@/lib/search'
import { applySale } from '@/lib/sale'
import { missingSaleColumns } from '@/lib/perfume-query'

// Lightweight catalog for the global search overlay, regenerated at most every 60 s.
export const dynamic = 'force-static'
export const revalidate = 60

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return Response.json([])

  const supabase = createClient(url, key)
  const COLS = `id, name, brand, price, original_price, in_stock, featured, category, gender,
             concentration, volume_ml, scent_type, notes_top, notes_heart, notes_base, description,
             images:perfume_images(url, is_primary, sort_order)`
  let res = await supabase.from('perfumes').select(`${COLS}, sale_starts_at, sale_ends_at`)
  if (missingSaleColumns(res.error)) res = await supabase.from('perfumes').select(COLS) as typeof res
  const { data, error } = res
  if (error || !data) return Response.json([])

  const now = Date.now()
  const items: SearchablePerfume[] = data.map(row => {
    // offer schedule applied, then the schedule fields dropped from the payload
    const { images, description, sale_starts_at: _s, sale_ends_at: _e, ...p } = applySale(row, now)
    void _s; void _e
    const sorted = [...(images ?? [])].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order,
    )
    return {
      ...p,
      // keep the payload small: only the start of the description is searched
      description: (description ?? '').slice(0, 220),
      image: sorted[0]?.url,
    }
  })
  return Response.json(items)
}
