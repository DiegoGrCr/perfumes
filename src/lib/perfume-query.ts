import type { PostgrestError } from '@supabase/supabase-js'
import type { Perfume } from '@/types/perfume'
import { PUBLIC_PERFUME_SELECT, PUBLIC_PERFUME_SELECT_LEGACY } from './columns'
import { applySale } from './sale'

type Result = { data: unknown; error: PostgrestError | null }

/** Column missing because migration 006 (offer schedule) hasn't been run yet. */
export const missingSaleColumns = (e: PostgrestError | null) =>
  !!e && (e.code === '42703' || /sale_(starts|ends)_at/.test(e.message))

/**
 * Runs a storefront perfume query with the public columns, falling back to the
 * pre-006 column list if needed, and applies the offer schedule to every row.
 *   const { data } = await selectPerfumes(cols => supabase.from('perfumes').select(cols).eq(…))
 */
export async function selectPerfumes(run: (cols: string) => PromiseLike<Result>): Promise<{ data: Perfume[] | null; error: PostgrestError | null }> {
  let r = await run(PUBLIC_PERFUME_SELECT)
  if (missingSaleColumns(r.error)) r = await run(PUBLIC_PERFUME_SELECT_LEGACY)
  if (r.error || !r.data) return { data: null, error: r.error }
  const now = Date.now()
  const rows = (Array.isArray(r.data) ? r.data : [r.data]) as Perfume[]
  return { data: rows.map(p => applySale(p, now)), error: null }
}

/** Single-row variant (`.single()` queries). */
export async function selectPerfume(run: (cols: string) => PromiseLike<Result>): Promise<Perfume | null> {
  const { data } = await selectPerfumes(run)
  return data?.[0] ?? null
}
