-- =============================================================================
-- DB layer cleanup
--
-- Fixes:
--   * transactions_insert_any (production never got the insert-own fix): any
--     signed-in user could record transactions attributed to someone else.
--   * Leftover alerts table/trigger, if present (not in production, but in
--     databases built from the April schema). Its UNIQUE (product_id,
--     alert_type, is_resolved) makes the second restock of any product that
--     went low twice fail with 23505.
--   * log_inventory_transaction() was overwritten by the pant migration:
--     adjustments were logged as 'stock_out' and notes were dropped.
--   * activity_insert_any let any signed-in user forge activity-log rows for
--     anyone. Only the SECURITY DEFINER triggers write to activity_logs now.
--   * TIMESTAMP (no time zone) columns were parsed as local time by browsers.
--     Converted to TIMESTAMPTZ (existing values are UTC).
--   * Deleting a user cascaded into deleting every product they had created —
--     and with it everyone's transactions for those products. User references
--     are now ON DELETE SET NULL so history and stock survive.
--   * paid_by_pant could be set on stock-out/adjustments; now ingress-only.
--   * Missing NOT NULLs, updated_at never maintained, profile email never synced.
--
-- Adds (all security_invoker / SECURITY INVOKER, so RLS still applies):
--   * product_stock              — products + current quantity + stock status
--   * contribution_totals        — per recorder × pant flag × product totals
--                                  (pant rows belong to the Pant pool)
--   * transaction_daily_totals() — gap-filled per-day totals (UTC)
--   * transaction_period_totals()— last 24h / 7d / 30d totals
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1. Remove leftover alerts feature
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_create_low_stock_alert ON public.inventory_status;
DROP FUNCTION IF EXISTS public.create_low_stock_alert();
DROP TABLE IF EXISTS public.alerts;


-- ---------------------------------------------------------------------------
-- 2. Timestamps → TIMESTAMPTZ, NOT NULL with defaults
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at AT TIME ZONE 'UTC';

ALTER TABLE public.products
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at AT TIME ZONE 'UTC';

ALTER TABLE public.inventory_transactions
  ALTER COLUMN transaction_date TYPE TIMESTAMPTZ USING transaction_date AT TIME ZONE 'UTC',
  ALTER COLUMN created_at       TYPE TIMESTAMPTZ USING created_at       AT TIME ZONE 'UTC';

ALTER TABLE public.inventory_status
  ALTER COLUMN last_updated TYPE TIMESTAMPTZ USING last_updated AT TIME ZONE 'UTC';

ALTER TABLE public.activity_logs
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC';

UPDATE public.profiles               SET created_at = now()       WHERE created_at IS NULL;
UPDATE public.profiles               SET updated_at = created_at  WHERE updated_at IS NULL;
UPDATE public.products               SET created_at = now()       WHERE created_at IS NULL;
UPDATE public.products               SET updated_at = created_at  WHERE updated_at IS NULL;
UPDATE public.inventory_transactions SET created_at = now()       WHERE created_at IS NULL;
UPDATE public.inventory_transactions SET transaction_date = created_at WHERE transaction_date IS NULL;
UPDATE public.inventory_status       SET last_updated = now()     WHERE last_updated IS NULL;
UPDATE public.activity_logs          SET created_at = now()       WHERE created_at IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN created_at SET NOT NULL, ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL, ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.products
  ALTER COLUMN created_at SET NOT NULL, ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL, ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.inventory_transactions
  ALTER COLUMN transaction_date SET NOT NULL, ALTER COLUMN transaction_date SET DEFAULT now(),
  ALTER COLUMN created_at       SET NOT NULL, ALTER COLUMN created_at       SET DEFAULT now();
ALTER TABLE public.inventory_status
  ALTER COLUMN last_updated SET NOT NULL, ALTER COLUMN last_updated SET DEFAULT now();
ALTER TABLE public.activity_logs
  ALTER COLUMN created_at SET NOT NULL, ALTER COLUMN created_at SET DEFAULT now();


-- ---------------------------------------------------------------------------
-- 3. Column constraints
-- ---------------------------------------------------------------------------

UPDATE public.products SET reorder_threshold = 5 WHERE reorder_threshold IS NULL;
ALTER TABLE public.products
  ALTER COLUMN reorder_threshold SET NOT NULL,
  ADD CONSTRAINT products_reorder_threshold_check CHECK (reorder_threshold >= 0),
  ADD CONSTRAINT products_name_check CHECK (length(trim(name)) > 0);

UPDATE public.inventory_status SET current_quantity = 0 WHERE current_quantity IS NULL;
ALTER TABLE public.inventory_status ALTER COLUMN current_quantity SET NOT NULL;

-- transaction_type: TEXT + CHECK (nullable) → NOT NULL enum, so generated
-- types get a proper union instead of `string`.
DELETE FROM public.inventory_transactions WHERE transaction_type IS NULL;
CREATE TYPE public.transaction_type AS ENUM ('ingress', 'egress', 'adjustment');
ALTER TABLE public.inventory_transactions
  DROP CONSTRAINT IF EXISTS inventory_transactions_transaction_type_check,
  ALTER COLUMN transaction_type TYPE public.transaction_type USING transaction_type::public.transaction_type,
  ALTER COLUMN transaction_type SET NOT NULL;

CREATE TYPE public.stock_status AS ENUM ('out', 'low', 'ok');

-- Pant pays for restocks only. Clear any stray flags before enforcing.
UPDATE public.inventory_transactions SET paid_by_pant = FALSE
WHERE paid_by_pant AND transaction_type <> 'ingress';
ALTER TABLE public.inventory_transactions
  ADD CONSTRAINT inventory_transactions_pant_ingress_only
  CHECK (NOT paid_by_pant OR transaction_type = 'ingress');

ALTER TABLE public.inventory_transactions
  ADD CONSTRAINT inventory_transactions_notes_length CHECK (notes IS NULL OR length(notes) <= 500);


-- ---------------------------------------------------------------------------
-- 4. User references: keep history when a user is deleted
-- ---------------------------------------------------------------------------

ALTER TABLE public.products
  ALTER COLUMN user_id DROP NOT NULL,
  DROP CONSTRAINT IF EXISTS products_user_id_fkey,
  ADD CONSTRAINT products_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.inventory_transactions
  ALTER COLUMN user_id DROP NOT NULL,
  DROP CONSTRAINT IF EXISTS inventory_transactions_user_id_fkey,
  ADD CONSTRAINT inventory_transactions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.activity_logs
  ALTER COLUMN user_id DROP NOT NULL,
  DROP CONSTRAINT IF EXISTS activity_logs_user_id_fkey,
  ADD CONSTRAINT activity_logs_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


-- ---------------------------------------------------------------------------
-- 5. Indexes for the app's access patterns
-- ---------------------------------------------------------------------------

-- Recent-activity feed and date-range aggregations across all users.
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.inventory_transactions (transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_activity_date     ON public.activity_logs (created_at DESC);
-- Tiny table, never filtered by category on the server.
DROP INDEX IF EXISTS public.idx_products_category;


-- ---------------------------------------------------------------------------
-- 6. Triggers
-- ---------------------------------------------------------------------------

-- updated_at maintenance (the app used to set it by hand, inconsistently).
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Keep profiles.email in sync when a user changes their auth email.
CREATE OR REPLACE FUNCTION public.handle_user_email_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.profiles SET email = NEW.email WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_changed ON auth.users;
CREATE TRIGGER on_auth_user_email_changed
AFTER UPDATE OF email ON auth.users
FOR EACH ROW
WHEN (OLD.email IS DISTINCT FROM NEW.email)
EXECUTE FUNCTION public.handle_user_email_change();

-- Stock recompute: also refresh the old product when a row is re-pointed
-- (as scripts/merge-duplicate-products.sql does).
CREATE OR REPLACE FUNCTION public.update_inventory_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  pid UUID;
BEGIN
  FOR pid IN
    SELECT DISTINCT p FROM unnest(ARRAY[
      CASE WHEN TG_OP <> 'DELETE' THEN NEW.product_id END,
      CASE WHEN TG_OP <> 'INSERT' THEN OLD.product_id END
    ]) AS p
    WHERE p IS NOT NULL
  LOOP
    -- The product may be mid-delete (cascade); skip so the FK doesn't fire.
    CONTINUE WHEN NOT EXISTS (SELECT 1 FROM public.products WHERE id = pid);

    INSERT INTO public.inventory_status (product_id, current_quantity, last_updated)
    SELECT pid,
           COALESCE(SUM(CASE WHEN t.transaction_type = 'ingress' THEN t.quantity ELSE -t.quantity END), 0),
           now()
    FROM public.inventory_transactions t
    WHERE t.product_id = pid
    ON CONFLICT (product_id) DO UPDATE
      SET current_quantity = EXCLUDED.current_quantity,
          last_updated     = EXCLUDED.last_updated;
  END LOOP;
  RETURN NULL;
END;
$$;

-- Every product gets a status row up front, so stock reads never miss one.
CREATE OR REPLACE FUNCTION public.init_inventory_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.inventory_status (product_id, current_quantity)
  VALUES (NEW.id, 0)
  ON CONFLICT (product_id) DO NOTHING;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_init_inventory_status ON public.products;
CREATE TRIGGER trg_init_inventory_status
AFTER INSERT ON public.products
FOR EACH ROW EXECUTE FUNCTION public.init_inventory_status();

INSERT INTO public.inventory_status (product_id, current_quantity)
SELECT p.id, 0 FROM public.products p
ON CONFLICT (product_id) DO NOTHING;

-- Audit log: correct action per type, keep notes AND pant, log deletions.
CREATE OR REPLACE FUNCTION public.log_inventory_transaction()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  rec public.inventory_transactions;
BEGIN
  rec := CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;

  INSERT INTO public.activity_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    -- Deletions are attributed to whoever deleted the row.
    CASE WHEN TG_OP = 'DELETE' THEN COALESCE(auth.uid(), rec.user_id) ELSE rec.user_id END,
    CASE
      WHEN TG_OP = 'DELETE'                   THEN 'transaction_deleted'
      WHEN rec.transaction_type = 'ingress'    THEN 'stock_in'
      WHEN rec.transaction_type = 'egress'     THEN 'stock_out'
      WHEN rec.transaction_type = 'adjustment' THEN 'stock_adjustment'
    END,
    'inventory_transaction',
    rec.id,
    jsonb_strip_nulls(jsonb_build_object(
      'product_id',       rec.product_id,
      'product_name',     (SELECT name FROM public.products WHERE id = rec.product_id),
      'quantity',         rec.quantity,
      'transaction_type', rec.transaction_type,
      'paid_by_pant',     rec.paid_by_pant,
      'notes',            rec.notes,
      'recorded_by',      rec.user_id
    ))
  );
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_inventory_transaction ON public.inventory_transactions;
CREATE TRIGGER trg_log_inventory_transaction
AFTER INSERT OR DELETE ON public.inventory_transactions
FOR EACH ROW EXECUTE FUNCTION public.log_inventory_transaction();

-- Repair rows written by the overwritten trigger.
UPDATE public.activity_logs l
SET action  = 'stock_adjustment',
    details = l.details || jsonb_strip_nulls(jsonb_build_object('notes', t.notes))
FROM public.inventory_transactions t
WHERE l.entity_id = t.id
  AND t.transaction_type = 'adjustment'
  AND l.action = 'stock_out';


-- ---------------------------------------------------------------------------
-- 7. RLS: authenticated role only, initplan-friendly auth.uid()
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "profiles_select_any"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"  ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);
-- Inserts happen only through handle_new_user() (SECURITY DEFINER).

DROP POLICY IF EXISTS "products_select_any" ON public.products;
DROP POLICY IF EXISTS "products_insert_any" ON public.products;
DROP POLICY IF EXISTS "products_update_any" ON public.products;
DROP POLICY IF EXISTS "products_delete_any" ON public.products;
CREATE POLICY "products_select_authenticated" ON public.products
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "products_insert_own" ON public.products
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "products_update_authenticated" ON public.products
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "products_delete_authenticated" ON public.products
  FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "transactions_select_any" ON public.inventory_transactions;
-- Still live in production: let any user insert rows attributed to anyone.
-- Permissive policies are OR'ed, so it must go for insert_own to mean anything.
DROP POLICY IF EXISTS "transactions_insert_any" ON public.inventory_transactions;
DROP POLICY IF EXISTS "transactions_insert_own" ON public.inventory_transactions;
DROP POLICY IF EXISTS "transactions_delete_own" ON public.inventory_transactions;
CREATE POLICY "transactions_select_authenticated" ON public.inventory_transactions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "transactions_insert_own" ON public.inventory_transactions
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "transactions_delete_own" ON public.inventory_transactions
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "status_select_any" ON public.inventory_status;
CREATE POLICY "status_select_authenticated" ON public.inventory_status
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "activity_select_any" ON public.activity_logs;
DROP POLICY IF EXISTS "activity_insert_any" ON public.activity_logs;
CREATE POLICY "activity_select_authenticated" ON public.activity_logs
  FOR SELECT TO authenticated USING (true);


-- ---------------------------------------------------------------------------
-- 8. Read models
-- ---------------------------------------------------------------------------

-- Products with live stock and a derived stock_status.
CREATE OR REPLACE VIEW public.product_stock
WITH (security_invoker = true) AS
SELECT
  p.id,
  p.name,
  p.category,
  p.reorder_threshold,
  p.user_id,
  p.created_at,
  p.updated_at,
  COALESCE(s.current_quantity, 0) AS quantity,
  (CASE
    WHEN COALESCE(s.current_quantity, 0) <= 0                   THEN 'out'
    WHEN COALESCE(s.current_quantity, 0) <= p.reorder_threshold THEN 'low'
    ELSE 'ok'
  END)::public.stock_status AS stock_status,
  s.last_updated
FROM public.products p
LEFT JOIN public.inventory_status s ON s.product_id = p.id;

-- Who contributed / consumed what, per recorder × pant flag × product.
-- Rows with is_pant = true belong to the Pant pool, NOT to user_id (who only
-- recorded the restock) — consumers must attribute them to Pant.
-- user_id stays a plain column so PostgREST can embed profiles(...).
-- Adjustments are corrections, not consumption, and are excluded.
CREATE OR REPLACE VIEW public.contribution_totals
WITH (security_invoker = true) AS
SELECT
  t.user_id,
  t.paid_by_pant                                                        AS is_pant,
  t.product_id,
  COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'ingress'), 0)::int AS stocked_in,
  COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'egress'),  0)::int AS taken,
  COALESCE(SUM(CASE WHEN t.transaction_type = 'ingress' THEN t.quantity ELSE -t.quantity END), 0)::int AS net,
  COUNT(*)::int                                                         AS transaction_count
FROM public.inventory_transactions t
WHERE t.transaction_type <> 'adjustment'
GROUP BY 1, 2, 3;

-- Per-day totals for the last p_days days (UTC), including empty days.
CREATE OR REPLACE FUNCTION public.transaction_daily_totals(p_days INTEGER DEFAULT 30)
RETURNS TABLE (day DATE, stocked_in INTEGER, taken INTEGER, adjusted INTEGER)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH days AS (
    SELECT generate_series(
      (now() AT TIME ZONE 'UTC')::date - (GREATEST(p_days, 1) - 1),
      (now() AT TIME ZONE 'UTC')::date,
      INTERVAL '1 day'
    )::date AS day
  )
  SELECT
    d.day,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'ingress'),    0)::int,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'egress'),     0)::int,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'adjustment'), 0)::int
  FROM days d
  LEFT JOIN public.inventory_transactions t
    ON (t.transaction_date AT TIME ZONE 'UTC')::date = d.day
  GROUP BY d.day
  ORDER BY d.day;
$$;

-- Rolling totals for the last 24 hours, 7 days and 30 days.
CREATE OR REPLACE FUNCTION public.transaction_period_totals()
RETURNS TABLE (period TEXT, stocked_in INTEGER, taken INTEGER, adjusted INTEGER, transaction_count INTEGER)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT
    p.period,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'ingress'),    0)::int,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'egress'),     0)::int,
    COALESCE(SUM(t.quantity) FILTER (WHERE t.transaction_type = 'adjustment'), 0)::int,
    COUNT(t.id)::int
  FROM (VALUES ('daily', INTERVAL '1 day'), ('weekly', INTERVAL '7 days'), ('monthly', INTERVAL '30 days'))
    AS p(period, span)
  LEFT JOIN public.inventory_transactions t ON t.transaction_date >= now() - p.span
  GROUP BY p.period, p.span
  ORDER BY p.span;
$$;

REVOKE ALL ON public.product_stock, public.contribution_totals FROM anon;
REVOKE EXECUTE ON FUNCTION public.transaction_daily_totals(INTEGER), public.transaction_period_totals() FROM anon, public;
GRANT  EXECUTE ON FUNCTION public.transaction_daily_totals(INTEGER), public.transaction_period_totals() TO authenticated;


-- ---------------------------------------------------------------------------
-- 9. SECURITY DEFINER functions are triggers only — not callable via /rpc
-- (flagged by the Supabase security advisor). Triggers fire regardless of the
-- caller's EXECUTE privilege, so this changes nothing for the app.
-- ---------------------------------------------------------------------------

REVOKE EXECUTE ON FUNCTION
  public.handle_new_user(),
  public.handle_user_email_change(),
  public.update_inventory_status(),
  public.init_inventory_status(),
  public.log_inventory_transaction()
FROM public, anon, authenticated;
