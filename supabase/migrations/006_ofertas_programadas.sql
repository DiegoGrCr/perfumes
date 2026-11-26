-- Ofertas programadas: fecha de inicio y fin opcionales para el descuento.
-- Una oferta sigue siendo price (precio de oferta) < original_price (precio normal).
-- Fuera de la ventana [sale_starts_at, sale_ends_at) la tienda muestra el precio normal sin descuento.
-- NULL en cualquiera de las dos = sin límite por ese lado.
ALTER TABLE public.perfumes
  ADD COLUMN IF NOT EXISTS sale_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS sale_ends_at   timestamptz;

ALTER TABLE public.perfumes
  DROP CONSTRAINT IF EXISTS perfumes_sale_window;
ALTER TABLE public.perfumes
  ADD CONSTRAINT perfumes_sale_window
  CHECK (sale_starts_at IS NULL OR sale_ends_at IS NULL OR sale_ends_at > sale_starts_at);

-- Columnas públicas: los visitantes (anon) solo leen las columnas listadas (ver migración 004).
GRANT SELECT (sale_starts_at, sale_ends_at) ON public.perfumes TO anon;

NOTIFY pgrst, 'reload schema';
