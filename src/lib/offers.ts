import { createClient } from '@supabase/supabase-js'
import { applySale } from './sale'
import { missingSaleColumns } from './perfume-query'

export interface OffersSummary {
  count: number
  maxPct: number
}

export const NO_OFFERS: OffersSummary = { count: 0, maxPct: 0 }

/** Server-side: how many active offers exist and the biggest discount. */
export async function getOffersSummary(): Promise<OffersSummary> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NO_OFFERS
  try {
    const supabase = createClient(url, key)
    let res = await supabase.from('perfumes').select('price, original_price, sale_starts_at, sale_ends_at').not('original_price', 'is', null)
    if (missingSaleColumns(res.error)) res = await supabase.from('perfumes').select('price, original_price').not('original_price', 'is', null) as typeof res
    const now = Date.now()
    const active = (res.data ?? [])
      .map(p => applySale(p, now))
      .filter((p): p is typeof p & { original_price: number } => !!p.original_price && p.original_price > p.price)
    return {
      count: active.length,
      maxPct: Math.max(0, ...active.map(p => Math.round((1 - p.price / p.original_price) * 100))),
    }
  } catch {
    return NO_OFFERS
  }
}
