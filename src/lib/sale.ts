/**
 * Scheduled offers.
 *
 * In the database an offer is `price` (offer price) < `original_price` (regular price),
 * optionally limited by `sale_starts_at` / `sale_ends_at`. Outside that window the store
 * must behave as if there were no offer: the regular price is the price and nothing is struck.
 * Every storefront query runs its rows through `applySale` so no component has to know.
 */

export interface SaleFields {
  price: number
  original_price?: number | null
  sale_starts_at?: string | null
  sale_ends_at?: string | null
}

export type SaleState = 'none' | 'scheduled' | 'active' | 'expired'

const TZ = 'America/Mexico_City'

export function saleState(p: SaleFields, now = Date.now()): SaleState {
  if (!p.original_price || p.original_price <= p.price) return 'none'
  if (p.sale_starts_at && now < Date.parse(p.sale_starts_at)) return 'scheduled'
  if (p.sale_ends_at && now >= Date.parse(p.sale_ends_at)) return 'expired'
  return 'active'
}

/** The row as the customer must see it right now (regular price when the offer isn't running). */
export function applySale<T extends SaleFields>(p: T, now = Date.now()): T {
  const s = saleState(p, now)
  if (s === 'scheduled' || s === 'expired') {
    return { ...p, price: p.original_price as number, original_price: null, sale_starts_at: null, sale_ends_at: null }
  }
  if (s === 'none') return { ...p, sale_starts_at: null, sale_ends_at: null }
  return p
}

/** "Termina hoy" / "Termina mañana" / "Hasta el 30 de nov." — null when the offer has no end. */
export function saleEndLabel(p: Pick<SaleFields, 'sale_ends_at'>, now = Date.now()): string | null {
  if (!p.sale_ends_at) return null
  const end = Date.parse(p.sale_ends_at)
  if (Number.isNaN(end) || end <= now) return null
  const day = (t: number) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(t) // YYYY-MM-DD in Mexico
  if (day(end) === day(now)) return 'Termina hoy'
  if (day(end) === day(now + 86_400_000)) return 'Termina mañana'
  const days = Math.ceil((end - now) / 86_400_000)
  if (days <= 6) return `Termina en ${days} días`
  return 'Hasta el ' + new Intl.DateTimeFormat('es-MX', { timeZone: TZ, day: 'numeric', month: 'short' }).format(end)
}

/** Admin: short status for an offer, or null when there is none. */
export function saleStatusLabel(p: SaleFields, now = Date.now()): { text: string; tone: 'on' | 'wait' | 'off' } | null {
  const s = saleState(p, now)
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat('es-MX', { timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(Date.parse(iso))
  if (s === 'scheduled') return { text: `Empieza ${fmt(p.sale_starts_at!)}`, tone: 'wait' }
  if (s === 'expired') return { text: `Terminó ${fmt(p.sale_ends_at!)}`, tone: 'off' }
  if (s === 'active' && p.sale_ends_at) return { text: `Hasta ${fmt(p.sale_ends_at)}`, tone: 'on' }
  return null
}

/** <input type="datetime-local"> value (local time) ⇄ ISO string. */
export const isoToLocalInput = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
export const localInputToIso = (v: string) => (v ? new Date(v).toISOString() : null)
