-- =============================================================================
-- Partycooler — Baseline (production state, verified 2026-12-15)
--
-- Consolidates the former scripts/schema.sql and every one-off script in
-- scripts/ (adjustments, pant, RLS fixes, unique product names) into the state
-- an existing production database is in. It intentionally preserves known
-- flaws — they are fixed by the next migration, so existing deployments and
-- fresh ones converge on exactly the same schema.
--
-- Verified against a schema dump of production (`supabase db dump --remote`):
-- no alerts table (it was dropped by hand at some point), and the permissive
-- transactions_insert_any policy is still in place.
--
-- EXISTING DATABASES: do not run this file. Mark it as applied instead:
--   supabase migration repair --status applied 20260325000000
-- then run `supabase db push` to apply the newer migrations.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT NOT NULL UNIQUE,
  name       TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- Any authenticated user can read any profile (needed for attribution display in transactions).
CREATE POLICY "profiles_select_any" ON profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup.
-- SET search_path = '' is required by Supabase (2024+) for SECURITY DEFINER
-- functions; all table references must be schema-qualified.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'name')
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ---------------------------------------------------------------------------
-- products
-- user_id records who created the product (attribution only).
-- All authenticated users can read/write all products.
-- ---------------------------------------------------------------------------

CREATE TABLE products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  category          TEXT,
  reorder_threshold INTEGER DEFAULT 5,
  created_at        TIMESTAMP DEFAULT NOW(),
  updated_at        TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_category ON products(user_id, category);
CREATE UNIQUE INDEX idx_products_name_unique ON products (lower(trim(name)));

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_select_any" ON products FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "products_insert_any" ON products FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "products_update_any" ON products FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "products_delete_any" ON products FOR DELETE USING (auth.uid() IS NOT NULL);


-- ---------------------------------------------------------------------------
-- inventory_transactions
-- user_id records who made the transaction (attribution only).
-- All authenticated users can read all transactions and delete their own.
-- ---------------------------------------------------------------------------

CREATE TABLE inventory_transactions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id       UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  transaction_type TEXT CHECK (transaction_type IN ('ingress', 'egress', 'adjustment')),
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  paid_by_pant     BOOLEAN NOT NULL DEFAULT FALSE,
  notes            TEXT,
  transaction_date TIMESTAMP DEFAULT NOW(),
  created_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_date ON inventory_transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_product   ON inventory_transactions(product_id, transaction_date DESC);

ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions_select_any" ON inventory_transactions FOR SELECT USING (auth.uid() IS NOT NULL);
-- NOTE: production still has the permissive insert policy — the planned
-- restrict_transaction_insert_to_self.sql was never applied there. Any signed-in
-- user can insert rows attributed to someone else. Fixed in the next migration.
CREATE POLICY "transactions_insert_any" ON inventory_transactions FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "transactions_delete_own" ON inventory_transactions FOR DELETE USING (auth.uid() = user_id);


-- ---------------------------------------------------------------------------
-- inventory_status
-- Global quantity per product. No user_id — maintained by trigger.
-- ---------------------------------------------------------------------------

CREATE TABLE inventory_status (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  current_quantity INTEGER DEFAULT 0,
  last_updated     TIMESTAMP DEFAULT NOW()
);

ALTER TABLE inventory_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "status_select_any" ON inventory_status FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE OR REPLACE FUNCTION update_inventory_status()
RETURNS TRIGGER AS $$
DECLARE
  new_quantity      INTEGER;
  target_product_id UUID;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);

  SELECT COALESCE(SUM(
    CASE WHEN transaction_type = 'ingress'    THEN  quantity
         WHEN transaction_type = 'egress'     THEN -quantity
         WHEN transaction_type = 'adjustment' THEN -quantity
         ELSE 0 END
  ), 0)
  INTO new_quantity
  FROM public.inventory_transactions
  WHERE product_id = target_product_id;

  INSERT INTO public.inventory_status (product_id, current_quantity, last_updated)
  VALUES (target_product_id, new_quantity, NOW())
  ON CONFLICT (product_id) DO UPDATE
    SET current_quantity = new_quantity, last_updated = NOW();

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE TRIGGER trg_update_inventory_status
AFTER INSERT OR UPDATE OR DELETE ON inventory_transactions
FOR EACH ROW EXECUTE FUNCTION update_inventory_status();



-- ---------------------------------------------------------------------------
-- activity_logs
-- user_id records who performed the action (attribution only).
-- All authenticated users can read all logs.
-- Every inventory transaction is logged automatically by trigger.
-- ---------------------------------------------------------------------------

CREATE TABLE activity_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   UUID,
  details     JSONB,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_activity_user_date ON activity_logs(user_id, created_at DESC);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity_select_any" ON activity_logs FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "activity_insert_any" ON activity_logs FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- NOTE: this is the add_pant_payment.sql version, which (applied after the
-- adjustment migration) overwrote the adjustment-aware version: adjustments are
-- logged as 'stock_out' and notes are dropped. Fixed in the next migration.
CREATE OR REPLACE FUNCTION log_inventory_transaction()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.activity_logs (user_id, action, entity_type, entity_id, details)
  VALUES (
    NEW.user_id,
    CASE WHEN NEW.transaction_type = 'ingress' THEN 'stock_in' ELSE 'stock_out' END,
    'inventory_transaction',
    NEW.id,
    jsonb_build_object(
      'product_id',       NEW.product_id,
      'quantity',         NEW.quantity,
      'transaction_type', NEW.transaction_type,
      'paid_by_pant',     NEW.paid_by_pant
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE TRIGGER trg_log_inventory_transaction
AFTER INSERT ON inventory_transactions
FOR EACH ROW EXECUTE FUNCTION log_inventory_transaction();
