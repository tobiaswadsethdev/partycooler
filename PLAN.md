# Partycooler - Implementation Plan

A responsive web application for real-time inventory management of drinks and products in refrigeration systems.

---

## Quick Reference

| Aspect | Choice |
|--------|--------|
| **Database** | Supabase PostgreSQL |
| **Device Model** | Single device per user |
| **Authentication** | Simple email/password |
| **Alerts** | Removed — low stock count still shown on dashboard |

---

## Implementation Phases

### Phase 1: Foundation & Authentication

**Goal:** Set up Supabase integration and basic authentication flow

- [x] **1.1** Request Supabase integration and configure environment variables
- [x] **1.2** Set up Supabase client/server utilities (`lib/supabase/`)
- [x] **1.3** Create route protection (`proxy.ts` — Next.js 16 uses `proxy` convention, not `middleware`)
- [x] **1.4** Create profiles table with RLS and signup trigger (see `scripts/schema.sql`)
- [x] **1.5** Build authentication pages:
  - `/auth/login/page.tsx`
  - `/auth/sign-up/page.tsx`
  - `/auth/sign-up-success/page.tsx`
  - `/auth/error/page.tsx`
- [x] **1.6** Create protected layout with sidebar navigation (uses shadcn `SidebarProvider`)

**SQL Script - 001_create_profiles.sql:**
```sql
-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  device_name TEXT DEFAULT 'My Cooler',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- RLS policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- Updated to profiles_select_any so transaction attribution (By column) shows other users' names.
CREATE POLICY "profiles_select_any" ON profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email)
  VALUES (new.id, new.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

---

### Phase 2: Product Management

**Goal:** Full CRUD operations for product catalog

- [x] **2.1** Create products table (see `scripts/schema.sql`)
- [x] **2.2** Create TypeScript types (`lib/types/index.ts`)
- [x] **2.3** Build components:
  - `components/products/ProductsList.tsx` - Table with sorting/filtering
  - `components/products/AddProductModal.tsx` - Create product form
  - `components/products/EditProductModal.tsx` - Edit product form
  - `components/products/DeleteProductButton.tsx` - Delete with confirmation
  - `components/products/ProductForm.tsx` - Shared form (used by Add and Edit modals)
- [x] **2.4** Create products page: `/protected/products/page.tsx`
- [x] **2.5** Implement Server Actions for product CRUD (`lib/actions/products.ts`)

**SQL Script - 002_create_products.sql:**
```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  sku TEXT,
  unit_price DECIMAL(10, 2),
  reorder_threshold INTEGER DEFAULT 5,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_category ON products(user_id, category);

-- RLS policies
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_select_own" ON products FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "products_insert_own" ON products FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "products_update_own" ON products FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "products_delete_own" ON products FOR DELETE USING (auth.uid() = user_id);
```

---

### Phase 3: Inventory Tracking

**Goal:** Record and track stock movements (ingress/egress)

- [x] **3.1** Create inventory_transactions table (see `scripts/schema.sql`)
- [x] **3.2** Create inventory_status table with update trigger (see `scripts/schema.sql`)
- [x] **3.3** Build components:
  - `components/inventory/TransactionForm.tsx` - Record transactions
  - `components/inventory/TransactionHistory.tsx` - History table
  - `components/inventory/QuickActionsPanel.tsx` - Quick stock shortcuts
- [x] **3.4** Create inventory page: `/protected/inventory/page.tsx`
- [x] **3.5** Implement Server Actions for transactions (`lib/actions/transactions.ts`)

**SQL Script - 003_create_inventory_transactions.sql:**
```sql
CREATE TABLE inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  transaction_type TEXT CHECK (transaction_type IN ('ingress', 'egress')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  notes TEXT,
  transaction_date TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_transactions_user_date ON inventory_transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_product ON inventory_transactions(product_id, transaction_date DESC);

-- RLS policies
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions_select_own" ON inventory_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "transactions_insert_own" ON inventory_transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
```

**SQL Script - 004_create_inventory_status.sql:**
```sql
CREATE TABLE inventory_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  current_quantity INTEGER DEFAULT 0,
  last_updated TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- RLS policies
ALTER TABLE inventory_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "status_select_own" ON inventory_status FOR SELECT USING (auth.uid() = user_id);

-- Trigger to update inventory status after transactions
CREATE OR REPLACE FUNCTION update_inventory_status()
RETURNS TRIGGER AS $$
DECLARE
  new_quantity INTEGER;
  target_user_id UUID;
  target_product_id UUID;
BEGIN
  target_user_id := COALESCE(NEW.user_id, OLD.user_id);
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);

  SELECT COALESCE(SUM(
    CASE WHEN transaction_type = 'ingress' THEN quantity
         WHEN transaction_type = 'egress' THEN -quantity
         ELSE 0 END
  ), 0)
  INTO new_quantity
  FROM inventory_transactions
  WHERE product_id = target_product_id AND user_id = target_user_id;

  INSERT INTO inventory_status (user_id, product_id, current_quantity, last_updated)
  VALUES (target_user_id, target_product_id, new_quantity, NOW())
  ON CONFLICT (user_id, product_id) DO UPDATE
  SET current_quantity = new_quantity, last_updated = NOW();

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_update_inventory_status
AFTER INSERT OR UPDATE OR DELETE ON inventory_transactions
FOR EACH ROW EXECUTE FUNCTION update_inventory_status();
```

---

### Phase 4: Dashboard & Visualization

**Goal:** Create main dashboard with charts and statistics

- [x] **4.1** Build dashboard components:
  - `components/dashboard/InventorySummaryCards.tsx` - KPI cards (4-up grid)
  - `components/dashboard/InventoryStatusChart.tsx` - Horizontal bar chart; bars turn red at/below reorder threshold
  - `components/dashboard/TransactionTrendChart.tsx` - Dual area chart (ingress green / egress red), 14 days
  - `components/dashboard/AlertBanner.tsx` - Low stock warning banner with link to alerts page
  - Note: `QuickStatsPanel` was not built separately — stats are embedded in `InventorySummaryCards`
- [x] **4.2** Create dashboard page: `/protected/dashboard/page.tsx`
- [x] **4.3** Implement data fetching with aggregations (`lib/actions/dashboard.ts`)
- [x] **4.4** Responsive chart layouts — side-by-side on desktop, stacked on mobile

---

### Phase 5: Alerts System

**Goal:** Automated low stock alerts and management

- [x] **5.1** Create alerts table with low-stock trigger (see `scripts/schema.sql`)
- [x] **5.2** Build components:
  - `components/alerts/AlertsList.tsx` - Tabbed active/resolved lists with "Resolve all" button
  - `components/alerts/AlertItem.tsx` - Individual alert card with resolve + delete actions
- [x] **5.3** Create alerts page: `/protected/alerts/page.tsx`
- [x] **5.4** Add mark-as-resolved functionality (per-alert and bulk resolve-all)
- [x] **5.5** AlertBanner already integrated into dashboard in Phase 4

**SQL Script - 005_create_alerts.sql:**
```sql
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  alert_type TEXT CHECK (alert_type IN ('low_stock', 'expiry_warning')),
  is_resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP
);

-- RLS policies
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alerts_select_own" ON alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "alerts_update_own" ON alerts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "alerts_delete_own" ON alerts FOR DELETE USING (auth.uid() = user_id);

-- Trigger to create low stock alerts
CREATE OR REPLACE FUNCTION create_low_stock_alert()
RETURNS TRIGGER AS $$
DECLARE
  threshold INTEGER;
BEGIN
  SELECT reorder_threshold INTO threshold
  FROM products WHERE id = NEW.product_id;

  IF NEW.current_quantity <= threshold THEN
    INSERT INTO alerts (user_id, product_id, alert_type)
    VALUES (NEW.user_id, NEW.product_id, 'low_stock')
    ON CONFLICT DO NOTHING;
  ELSE
    -- Auto-resolve if stock is now above threshold
    UPDATE alerts
    SET is_resolved = TRUE, resolved_at = NOW()
    WHERE product_id = NEW.product_id
      AND user_id = NEW.user_id
      AND alert_type = 'low_stock'
      AND is_resolved = FALSE;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_create_low_stock_alert
AFTER INSERT OR UPDATE ON inventory_status
FOR EACH ROW EXECUTE FUNCTION create_low_stock_alert();
```

---

### Phase 6: Activity Summary

**Goal:** Historical reporting and activity logs

- [x] **6.1** Create activity_logs table with auto-log trigger (see `scripts/schema.sql`)
- [x] **6.2** Build components:
  - `components/activity/ActivitySummaryCards.tsx` - Daily/weekly/monthly stat cards (ingress, egress, net, count)
  - `components/activity/ActivityChart.tsx` - Grouped bar chart (30-day, stock in vs out)
  - `components/activity/ActivityLog.tsx` - Searchable table (desktop) + card list (mobile)
- [x] **6.3** Create activity page: `/protected/activity/page.tsx`
- [x] **6.4** Implement aggregation queries for summaries (`lib/actions/activity.ts`)

**SQL Script - 006_create_activity_logs.sql:**
```sql
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index for performance
CREATE INDEX idx_activity_user_date ON activity_logs(user_id, created_at DESC);

-- RLS policies
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity_select_own" ON activity_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "activity_insert_own" ON activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
```

---

### Phase 7: Polish & Optimization

**Goal:** Production-ready application

- [x] **7.1** Add loading states and skeleton screens — `loading.tsx` for all 5 protected routes, matching page layouts
- [x] **7.2** Implement error boundaries — `app/protected/error.tsx` with reset button, covers all protected pages
- [x] **7.3** Toast notifications — Sonner integrated in Phase 2; all CRUD and resolve actions show toasts
- [x] **7.4** Mobile responsiveness — sidebar hidden on mobile with bottom nav, tables convert to card lists, charts are responsive containers, bottom padding accounts for nav bar
- [x] **7.5** Accessibility — `aria-label` on all search inputs, `aria-current="page"` on active nav links (sidebar + mobile nav), `role="status"` + `aria-live="polite"` on dynamic counts, `sr-only` on icon-only buttons
- [x] **7.6** Performance — "Show more" pagination (20/page) on TransactionHistory and ActivityLog; dashboard data fetched in parallel with `Promise.all`

---

### Phase 8: Settings & Dark Mode

**Goal:** User profile management and system-aware theme switching

- [x] **8.1** Add `name` column to `profiles` table (consolidated into `scripts/schema.sql`)
- [x] **8.2** Update sign-up form to collect display name on registration
- [x] **8.3** Create `lib/actions/profile.ts` — `getProfile` and `updateProfile` server actions
- [x] **8.4** Build `components/settings/ProfileForm.tsx` — editable name field, read-only email
- [x] **8.5** Create settings page: `/protected/settings/page.tsx`
- [x] **8.6** Update `AppSidebar` to display user's name (or email fallback) and Settings link
- [x] **8.7** Update protected layout to fetch and pass profile name to sidebar
- [x] **8.8** Wire up `ThemeProvider` (`next-themes`) in `app/layout.tsx` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`
- [x] **8.9** Create `components/layout/ThemeToggle.tsx` — ghost icon button toggling Sun/Moon with mounted guard
- [x] **8.10** Add `ThemeToggle` to `Header` (top-right, `ml-auto`) and add Settings route title

---

### Phase 9: Delete Own Transactions

**Goal:** Allow users to delete transactions they personally recorded

- [x] **9.1** Add `transactions_delete_own` RLS policy to `scripts/schema.sql` (and run in Supabase SQL editor: `CREATE POLICY "transactions_delete_own" ON inventory_transactions FOR DELETE USING (auth.uid() = user_id);`)
- [x] **9.2** Add `deleteTransaction` server action to `lib/actions/transactions.ts` — auth check + ownership check + delete + revalidate
- [x] **9.3** Create `components/inventory/DeleteTransactionButton.tsx` — AlertDialog confirmation, follows `DeleteProductButton` pattern
- [x] **9.4** Update `app/protected/inventory/page.tsx` — fetch current user, pass `currentUserId` prop to `TransactionHistory`
- [x] **9.5** Update `components/inventory/TransactionHistory.tsx` — new `currentUserId` prop, delete button column in desktop table and mobile cards (only shown for own transactions)

**Note:** Deleting a transaction correctly triggers the existing `update_inventory_status` DB trigger, so inventory counts auto-update. Activity logs are not written for deletions (the `log_inventory_transaction` trigger only fires on `INSERT`).

---

### Phase 10: Stock Diff Adjustment

**Goal:** Allow users to record stock discrepancies (when physical count is lower than the app shows), specifying how many units to deduct and a mandatory reason.

- [x] **10.1** Create `scripts/migration-add-adjustment.sql` — adds `notes TEXT` column, extends `transaction_type` CHECK to include `'adjustment'`, updates `update_inventory_status()` trigger to treat adjustments as deductions, updates `log_inventory_transaction()` trigger to emit `'stock_adjustment'` action with notes in details
- [x] **10.2** Update `lib/types/index.ts` — extend `transaction_type` union to `'ingress' | 'egress' | 'adjustment'`, add `notes?: string | null` to `InventoryTransaction`
- [x] **10.3** Add `adjustmentSchema`, `AdjustmentFormValues` type, and `createAdjustment` server action to `lib/actions/transactions.ts`
- [x] **10.4** Create `components/inventory/AdjustmentForm.tsx` — product select with current stock hint, "units to deduct" input, required reason textarea, calls `createAdjustment`
- [x] **10.5** Update `components/inventory/TransactionHistory.tsx` — add `txMeta()` helper for icon/color/label per type (amber `SlidersHorizontal` for adjustments), show `notes` in product cell (desktop) and below timestamp (mobile)
- [x] **10.6** Update `app/protected/inventory/page.tsx` — add "Stock adjustment" third tab hosting `AdjustmentForm`

**Note:** Adjustments reuse the existing `inventory_transactions` table. Deleting an adjustment row correctly reverts the stock via the existing trigger. Activity summaries currently bucket adjustments under egress totals (acceptable simplification).

---

### Phase 12: My Activity — Per-User Product Traffic Summary

**Goal:** Let each user see their own total ingress and egress per product, independent of other users' contributions.

- [x] **12.1** Add `UserProductSummary` interface to `lib/types/index.ts`
- [x] **12.2** Create `lib/actions/user-summary.ts` — `getUserProductSummaries()` server action that fetches the current user's transactions joined with products, aggregates client-side, and sorts by total volume descending
- [x] **12.3** Create `components/my-activity/UserProductSummaryTable.tsx` — searchable table (desktop) + card list (mobile) with ingress (green), egress (red), net change (colored), and transaction count columns; "Show more" pagination at 20/page
- [x] **12.4** Add "My contributions by product" section to `/protected/activity/page.tsx` — calls both `getActivityData` and `getUserProductSummaries` in parallel; table renders below the transaction log
- [x] **12.5** Added `all_total` field (global ingress + egress across all users) to `UserProductSummary` so each row shows both personal and team-wide totals for the product

**Note:** Adjustments are counted in `my_transaction_count` but excluded from directional ingress/egress totals. The separate `/protected/my-activity` route was removed — the summary lives on the Activity page.

---

### Phase 13: Pant Payment Attribution

**Goal:** Allow stock-in transactions to be attributed to Pant (the Swedish bottle recycling deposit system) instead of the recording user.

- [x] **13.1** Create `scripts/migrations/add_pant_payment.sql` — `ALTER TABLE inventory_transactions ADD COLUMN paid_by_pant BOOLEAN NOT NULL DEFAULT FALSE`; update `log_inventory_transaction()` trigger to include `paid_by_pant` in `activity_logs.details` JSONB
- [x] **13.2** Update `scripts/schema.sql` — add `paid_by_pant` column to `inventory_transactions` definition; update trigger function body to match
- [x] **13.3** Update `lib/types/index.ts` — add `paid_by_pant?: boolean` to `InventoryTransaction` interface
- [x] **13.4** Update `lib/actions/transactions.ts` — add `paid_by_pant` to `transactionSchema` (optional boolean, default false) and pass it in the DB insert
- [x] **13.5** Update `components/inventory/TransactionForm.tsx` — add `paid_by_pant` to local Zod schema and `defaultValues`; render a "Paid by Pant" checkbox only when `transaction_type === 'ingress'`; reset flag to false when switching to egress
- [x] **13.6** Update `components/inventory/TransactionHistory.tsx` — show "Pant" in the "By" column (desktop table + mobile card) when `paid_by_pant` is true
- [x] **13.7** Update `components/activity/ActivityLog.tsx` — show "Pant" in the "By" column (desktop table + mobile card) when `details.paid_by_pant` is true

---

### Phase 14: Homepage/Dashboard Redesign

**Goal:** Consolidate the transaction form and personal activity summary into a dedicated Home page; add a team activity cross-table on the Activity page; improve the transaction form UX.

- [x] **14.1** Create `/protected/home/page.tsx` — new landing page with TransactionForm (sticky right), ProductStockList (left), and UserProductSummaryTable (below left)
- [x] **14.2** Create `components/dashboard/ProductStockList.tsx` — table of all products with current stock, low-stock badges, mobile card view
- [x] **14.3** Update `components/inventory/TransactionForm.tsx` — accept `inventoryStatus` prop; show quantity in product dropdown; disable/grey out 0-stock items on egress; add "Stock adjustment" checkbox for egress (submits as `adjustment` type); keep "Paid by Pant" checkbox ingress-only
- [x] **14.4** Update `lib/actions/transactions.ts` — extend `transaction_type` enum to include `'adjustment'`; update `revalidatePath` calls to `/protected/home` and `/protected/activity`
- [x] **14.5** Add `getUserProductMatrix()` to `lib/actions/user-summary.ts` — aggregates net per user×product across all non-pant, non-adjustment transactions; returns users, products, and nets map
- [x] **14.6** Create `components/activity/UserProductMatrix.tsx` — horizontally-scrollable cross-table with frozen user column, colour-coded net cells, and row totals
- [x] **14.7** Update `/protected/activity/page.tsx` — remove UserProductSummaryTable; add UserProductMatrix "Team activity overview" section
- [x] **14.8** Update `components/layout/AppSidebar.tsx` — add Home nav item (first), remove Inventory nav item, update logo link to `/protected/home`
- [x] **14.9** Update `app/page.tsx` — redirect authenticated users to `/protected/home`
- [x] **14.10** Delete orphaned files: `app/protected/inventory/`, `components/inventory/AdjustmentForm.tsx`, `components/inventory/QuickActionsPanel.tsx`, `components/inventory/TransactionHistory.tsx`, `components/my-activity/UserProductSummaryTable.tsx`

**Note:** The existing Dashboard page (`/protected/dashboard`) is unchanged. The stock adjustment functionality previously on the dedicated Inventory page is now accessible via the "Stock adjustment" checkbox in the transaction form on the Home page.

---

### Phase 11: Change Password

**Goal:** Allow users to change their password from the settings page

- [x] **11.1** Add `changePasswordSchema`, `ChangePasswordValues` type, and `changePassword` server action to `lib/actions/profile.ts` — verifies current password via `signInWithPassword` before calling `updateUser`
- [x] **11.2** Create `components/settings/ChangePasswordForm.tsx` — three password fields (current, new, confirm), inline Zod validation, toast feedback, form resets on success
- [x] **11.3** Update `app/protected/settings/page.tsx` — add "Password" card section below "Profile" card

---

### Phase 15: My Transactions on Homepage + Delete on Activity Log

**Goal:** Surface the logged-in user's own transactions on the Home page with delete buttons; add per-user delete buttons to the Activity page transaction log.

- [x] **15.1** Make `productName` optional in `components/inventory/DeleteTransactionButton.tsx` — dialog description and SR-only label gracefully omit the product name when not provided
- [x] **15.2** Add `getUserTransactions(limit = 50)` server action to `lib/actions/transactions.ts` — queries `inventory_transactions` filtered by `user.id` with the same product+profile join as `getTransactions`
- [x] **15.3** Create `components/my-activity/MyTransactionsList.tsx` — searchable table (desktop) + card list (mobile) showing the current user's transactions with `DeleteTransactionButton` on every row; same pagination and badge patterns as `ActivityLog`
- [x] **15.4** Update `app/protected/home/page.tsx` — add `getUserTransactions()` to `Promise.all`, import `MyTransactionsList`, render "My transactions" section below "My activity summary"
- [x] **15.5** Update `components/activity/ActivityLog.tsx` — add optional `currentUserId` prop; show `DeleteTransactionButton` (using `entity_id` as transaction ID) on rows where `log.user_id === currentUserId`; empty `<TableCell>` placeholder on other rows keeps column alignment
- [x] **15.6** Update `app/protected/activity/page.tsx` — call `createClient().auth.getUser()` at the top, pass `user?.id` as `currentUserId` to `ActivityLog`

**Note:** The `activity_logs` trigger only fires on INSERT, so log rows persist after transaction deletion. If a user clicks delete on the Activity page after the transaction was already deleted elsewhere, `deleteTransaction` returns "Transaction not found" which shows as a toast error — acceptable behaviour.

---

### Phase 16: Product Name in Global Activity Log

**Goal:** Make each row in the Activity page's global transaction log self-describing by showing the product name alongside the quantity.

- [x] **16.1** Add optional `product?: { id: string; name: string }` to `ActivityLog` interface in `lib/types/index.ts`
- [x] **16.2** Update `getActivityData()` in `lib/actions/activity.ts` — collect distinct `product_id`s from `activity_logs.details` (JSONB, no FK), batch-fetch matching rows from `products`, and attach `product` to each log before returning
- [x] **16.3** Update `components/activity/ActivityLog.tsx` — show product name as the primary line in the desktop Details cell (bold, qty/notes secondary); on mobile, promote product name to the card header with the action label as subtitle; fall back to current layout when `product` is missing (deleted/unavailable)
- [x] **16.4** Extend the activity-log search filter to match on `product.name`

**Note:** The activity log stores `product_id` inside the `details` JSONB, so Supabase's FK-based join can't be used — the product lookup is a second query keyed off the fetched logs. `products` RLS is permissive for authenticated users (`scripts/schema.sql:72`), so teammates' products resolve correctly.

---

### Phase 17: Home as Default Post-Login Landing

**Goal:** Make `/protected/home` the consistent landing page after authentication. Phase 14.9 already routed root-page hits to Home, but explicit login and the auth-page middleware kickout still sent users to `/protected/dashboard`.

- [x] **17.1** Update `app/auth/login/page.tsx` — push to `/protected/home` after successful `signInWithPassword` (was `/protected/dashboard`)
- [x] **17.2** Update `proxy.ts` — redirect authenticated users visiting `/auth/*` to `/protected/home` (was `/protected/dashboard`)

**Note:** The Dashboard page itself (`/protected/dashboard`) and its sidebar/mobile-nav links are unchanged — it's still accessible, just no longer the default landing.

---

### Phase 18: Hosted MCP Server for Drink Consumption

**Goal:** Let AI assistants record drink consumption via a central Model Context Protocol server hosted by the app itself — users connect by URL, nothing to install.

- [x] **18.1** Add `lib/mcp/tools.ts` — `consume_drink` (drink + optional quantity → egress transaction, always attributed to the authenticated caller) and `list_drinks` (products with current stock); drink names matched case-insensitively (exact first, then substring) with available options returned on miss
- [x] **18.2** Add `app/api/mcp/[transport]/route.ts` — Streamable HTTP endpoint via `mcp-handler`, wrapped in `withMcpAuth`; bearer tokens are Supabase access tokens verified per request with `auth.getUser()`, and all tool DB access uses a client scoped to the caller's token (RLS as that user)
- [x] **18.3** Add `app/.well-known/oauth-protected-resource/route.ts` — RFC 9728 metadata pointing MCP clients at Supabase Auth (`<supabase-url>/auth/v1`) as OAuth 2.1 authorization server
- [x] **18.4** Add `app/oauth/consent/page.tsx` — consent page for Supabase's OAuth server (`getAuthorizationDetails` / `approveAuthorization` / `denyAuthorization`); redirects unauthenticated users to login and back
- [x] **18.5** Support a safe relative `?next=` return path on `/auth/login` so the consent flow survives a login round-trip

**Note:** Requires enabling the OAuth 2.1 server in the Supabase dashboard (Authentication → OAuth Server) with authorization URL path `/oauth/consent`. MCP clients self-register via dynamic client registration; no per-user config or credentials. User/drink matching runs in application code against full table fetches — tables are small and this avoids `.or()` filter-injection quirks. `@modelcontextprotocol/sdk` is pinned to 1.26.0 (exact peer dependency of `mcp-handler` 1.x). *Superseded in Phase 20:* migrated to `mcp-handler` 2.x + `@modelcontextprotocol/server` v2 to resolve security advisories.

---

### Phase 19: Merge Duplicate Products + Unique Product Names

**Goal:** Collapse two `products` rows with the same name (two "Pepsi Max") into one that carries the combined stock and the full history, then stop duplicates from being created again.

- [x] **19.1** Add `scripts/merge-duplicate-products.sql` — one-off data fix, run in the Supabase SQL Editor. A single `DO` block that keeps the oldest matching row, fills only its NULL `category`/`reorder_threshold` from the duplicates, re-points `inventory_transactions.product_id` and `activity_logs.details->>'product_id'` at it, then deletes the duplicates
- [x] **19.2** Add `scripts/migrations/unique_product_name.sql` — guard that aborts with a readable message if duplicates remain, then `CREATE UNIQUE INDEX idx_products_name_unique ON products (lower(trim(name)))`
- [x] **19.3** Update `lib/actions/products.ts` — map SQLSTATE `23505` to "A product with that name already exists" in `createProduct` and `updateProduct`, so the new index doesn't surface a raw constraint violation in the Add/Edit Product modal

**Note:** Ordering is dictated by the triggers. `update_inventory_status()` recomputes only `COALESCE(NEW.product_id, OLD.product_id)`, so re-pointing transactions refreshes the keeper's `inventory_status` — giving it the combined stock — while leaving each duplicate's status row stale; those are cleaned up by `ON DELETE CASCADE`, which is why the product delete comes last. `log_inventory_transaction()` fires on INSERT only, so re-pointing creates no spurious log rows, but it also means the stale `details.product_id` must be rewritten explicitly (JSONB, no FK). The SQL Editor is required rather than a Node script: `inventory_transactions` and `activity_logs` have no UPDATE policy, so the re-pointing affects zero rows under a publishable-key session. The merge is not reversible — the file opens with a preview query to run first.

---

### Phase 20: SaaS UI Redesign & Dependency Upgrades

**Goal:** Make Partycooler look and feel like a professional SaaS product — new visual language, consolidated information architecture, and a fully patched dependency tree.

**Design system**
- [x] **20.1** New tokens in `app/globals.css` — indigo brand on cool zinc neutrals (light + dark), `--brand-glow`, 12px radius, Geist via `next/font` CSS variables; utilities `.bg-grid`, `.bg-glow`, `.mask-fade-b`, `.text-gradient`, `.text-brand-gradient`
- [x] **20.2** Shared primitives in `components/shared/` — `PageHeader`, `Panel`, `StatCard`, `StatusPill`, `DataTable` (`DataCard`, `headRowClass`, `bodyRowClass`, `EmptyRow`), `SearchInput`, `ShowMore`, `UnderlineTabs`, `TransactionType` (label/tone/icon/sign per type)
- [x] **20.3** Brand mark (`components/brand/Logo.tsx`)

**App shell**
- [x] **20.4** Inset sidebar with grouped nav, low-stock badge on Inventory, MCP promo card, `UserMenu` dropdown (settings, theme, sign out); nav defined once in `components/layout/nav.ts`
- [x] **20.5** Sticky translucent header with breadcrumb, ⌘K `CommandMenu` (navigation, theme, record, per-product quick log/restock) and Record button
- [x] **20.6** Floating mobile bottom nav with a central Record button
- [x] **20.7** Global record dialog — `RecordTransactionProvider` in the protected layout (fetches products + stock), `useRecordTransaction().openRecord({ productId, type })`, `RecordButton`; `TransactionForm` redesigned with a segmented type control and quantity stepper

**Information architecture (consolidated)**
- [x] **20.8** Overview (`/protected/home`) replaces Home + Dashboard — KPI cards, 14-day trend, Needs restock (inline restock), Recent activity feed, Your top drinks
- [x] **20.9** Inventory (`/protected/inventory`) replaces Products + the Home stock list — `InventoryTable` with status filter tabs (with counts), category filter, search, stock bars, inline restock/edit/delete; KPI strip
- [x] **20.10** Activity — summaries + chart, then underline tabs: All activity · My transactions · My summary · Team
- [x] **20.11** Settings — two-column rows; new Integrations row with copyable MCP URL
- [x] **20.12** Redirects `/protected/dashboard` → `/protected/home` and `/protected/products` → `/protected/inventory` (`next.config.mjs`); server actions now `revalidatePath('/protected', 'layout')` so the sidebar badge and record dialog refresh too

**Public pages**
- [x] **20.13** Marketing landing at `/` for signed-out visitors (hero, product preview, features, how it works, MCP, CTA)
- [x] **20.14** Split-screen auth layout with brand panel; restyled sign-up success, auth error and OAuth consent pages

**Dependencies**
- [x] **20.15** Upgrade Next 16.5, React 19.3, all Radix primitives, Supabase JS/SSR, Tailwind 4.3, date-fns, react-hook-form, etc.; `npm audit` → 0 vulnerabilities (was 20, incl. 3 critical)
- [x] **20.16** zod 4 + `@hookform/resolvers` 5 — `parsed.error.errors` → `.issues`; forms with `z.coerce` typed as `useForm<z.input, unknown, z.output>`
- [x] **20.17** `mcp-handler` 2 + `@modelcontextprotocol/server` v2 (replaces `@modelcontextprotocol/sdk`) — `inputSchema` takes `z.object(...)`, auth via `ctx.http?.authInfo`, `maxDuration` moved to a route segment export

**Notes:** The remaining majors (recharts 3, lucide-react 1, sonner 2, @vercel/analytics 2, TypeScript 7, @types/node 26, @hookform/resolvers 7) were upgraded in Phase 21. Type-only fixes for Supabase join inference (`as unknown as`) in `lib/actions/dashboard.ts` and `user-summary.ts` make `tsc --noEmit` pass cleanly (builds still set `ignoreBuildErrors`). Activity-log adjustments now display with a `-` sign and an amber "Adjustment" pill. The legacy MCP HTTP+SSE transport is no longer served by `mcp-handler` 2.

---

### Phase 21: DB Layer Cleanup & Remaining Upgrades

**Goal:** Put the schema under version control, fix the data bugs it had accumulated, push aggregation into Postgres, give the app a typed, server-only data layer — and make pant attribution consistent.

**Migrations (Supabase CLI)**
- [x] **21.1** `supabase/` project (`config.jsonc` with the OAuth server + dynamic registration enabled, `seed.sql` with demo users and 30 days of history); npm scripts `db:start`, `db:reset`, `db:push`, `db:types`
- [x] **21.2** `20260325000000_baseline.sql` — consolidates the old `scripts/schema.sql` and every one-off script into the actual production state (including its flaws); existing databases mark it applied with `supabase migration repair`
- [x] **21.3** `20261215120000_db_layer_cleanup.sql`, fixing:
  - leftover `alerts` table + trigger (never dropped in Phase 5's removal) — its `UNIQUE (product_id, alert_type, is_resolved)` made the *second* restock of any product that had gone low twice fail with 23505 (reproduced on the baseline)
  - `log_inventory_transaction()` overwritten by the pant migration — adjustments logged as `stock_out`, notes dropped; existing log rows repaired
  - `activity_insert_any` let any user forge activity-log rows for anyone — dropped
  - `TIMESTAMP` → `TIMESTAMPTZ` (browsers parsed the old values as local time)
  - `ON DELETE CASCADE` from users → products → everyone's transactions — now `SET NULL`, history and stock survive
  - `transaction_type` TEXT + nullable CHECK → `NOT NULL` enum; `stock_status` enum; `reorder_threshold`/`current_quantity` NOT NULL; non-empty names; notes ≤ 500
  - `paid_by_pant` restricted to ingress by CHECK
  - `updated_at` triggers, `profiles.email` sync from `auth.users`, status row created with each product, stock recompute handles re-pointed rows
  - deletions logged as `transaction_deleted` (attributed to the deleter)
  - RLS policies scoped `TO authenticated` with `(SELECT auth.uid())`; product inserts must be attributed to the caller
  - read models: `product_stock` view, `contribution_totals` view, `transaction_daily_totals()` and `transaction_period_totals()` (all security-invoker)
- [x] **21.4** Verified locally: fresh reset, upgrade from a populated baseline, RLS as `authenticated`/`anon`, user and product deletion, email sync

**App data layer**
- [x] **21.5** Generated `lib/supabase/database.types.ts`; typed browser/server/MCP clients; domain types in `lib/types` derived from it
- [x] **21.6** Reads moved out of `'use server'` files (which made them public RPC endpoints) into `lib/data/` — `server-only`, request-cached (`getCurrentUser`, `getCurrentProfile`, `getProductStock`), errors thrown to the error boundary instead of silently returning `[]`
- [x] **21.7** Aggregations moved to SQL — the team matrix and "My summary" previously fetched *every* transaction ever and would silently truncate at PostgREST's 1000-row cap
- [x] **21.8** Server Actions are mutations only (`lib/actions/{products,transactions,profile}.ts`, shared `ActionResult`); `deleteTransaction` relies on RLS; manual `updated_at` writes removed; removed unused `createAdjustment`
- [x] **21.9** Activity "All activity" reads transactions directly (product/recorder joins, reliable notes + pant, deleted rows disappear) — `ActivityLog` and `MyTransactionsList` merged into `TransactionsTable`
- [x] **21.10** MCP `list_drinks` / `consume_drink` read `product_stock` (list shows low/out markers)

**Pant attribution**
- [x] **21.11** Pant-paid restocks count towards a "Pant" contributor everywhere: team matrix row (plus "Former member" row for deleted accounts and a net-stock-change footer), excluded from "My summary" and "Top drinks", "Pant · recorded by …" with a Pant pill in transaction lists (`lib/attribution.ts`)

**Dependencies**
- [x] **21.12** Removed 31 unused shadcn components, a second (unused) toast system, `styles/globals.css`, and 22 unused packages (incl. react-day-picker, react-resizable-panels, embla, vaul, input-otp, autoprefixer)
- [x] **21.13** Upgraded recharts 3 (`chart.tsx` ported to `TooltipContentProps`/`DefaultLegendContentProps`; legends keep render order), lucide-react 1, sonner 2, @vercel/analytics 2, TypeScript 7, @types/node 26, @hookform/resolvers 7; `npm outdated` empty, `npm audit` clean

**Verified against production (read-only)**
- [x] **21.15** Schema dump of the linked project diffed against the baseline: production has **no** `alerts` table (dropped by hand at some point — the restock failure only affects databases built from the April schema) and still has the permissive **`transactions_insert_any`** policy (the Aug 28 insert-own fix was never applied). Baseline corrected to match; the only remaining diff is formatting and Supabase's platform-managed `rls_auto_enable` event trigger
- [x] **21.16** Cleanup migration now drops `transactions_insert_any` (permissive policies are OR'ed — without this the hole would have survived). Proven on the production-shaped baseline: cross-user insert accepted before, rejected after
- [x] **21.17** `REVOKE EXECUTE` on our `SECURITY DEFINER` trigger functions from `anon`/`authenticated` (Supabase advisor: callable via `/rpc`); triggers verified to still fire. Advisor warnings: 22 on production → 2 after the migration (the intentional shared-catalog product update/delete policies)
- [x] **21.18** Read-only data pre-flight on production: no rows violate the new constraints; 15 adjustment log rows mislabeled as `stock_out` (repaired by the migration); 780 transactions (bug 6 would have hit at 1,000)

**Team matrix readability**
- [x] **21.14** Heat-table redesign — Net balance / Taken / Stocked in toggle, validated indigo↔orange diverging tint (sqrt scale, values in text ink), per-cell tooltips with the in/out breakdown, scale legend, rows sorted by metric with Pant/former grouped below, columns by activity. Matrix data now carries `stockedIn`/`taken`/`net` per cell. Verified against 1,612 transactions: the UI matches SQL (the old client-side aggregation would have truncated at 1,000 rows)

**Notes:** `scripts/` is gone — everything in it is in the baseline migration (and git history). `merge-duplicate-products.sql` was dropped because the unique index makes duplicates impossible. Verified end-to-end against the local stack: login, ⌘K quick log (fixed: command values didn't contain the visible "Take a …" text), delete, team tab (fixed: server component imported a helper from a client module), and the MCP endpoint with a real OAuth access token.

---

## Directory Structure

```
/vercel/share/v0-project/
├── scripts/
│   ├── schema.sql                    # Full baseline schema (all tables, triggers, RLS)
│   ├── migration-add-adjustment.sql  # Phase 10: adds notes column + adjustment transaction type
│   └── migrations/
│       └── add_pant_payment.sql      # Phase 13: adds paid_by_pant column + updates trigger
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser client
│   │   ├── server.ts                 # Server client
│   │   └── proxy.ts                  # Session proxy
│   ├── types/
│   │   └── index.ts                  # TypeScript interfaces
│   ├── actions/
│   │   ├── products.ts               # Product server actions
│   │   ├── transactions.ts           # Transaction server actions
│   │   ├── alerts.ts                 # Alert server actions
│   │   └── profile.ts                # Profile server actions
│   └── utils/
│       └── calculations.ts           # Helper functions
│
├── components/
│   ├── ui/                           # shadcn/ui (pre-installed)
│   ├── layout/
│   │   ├── AppSidebar.tsx
│   │   ├── Header.tsx
│   │   ├── MobileNav.tsx
│   │   └── ThemeToggle.tsx
│   ├── dashboard/
│   │   ├── InventorySummaryCards.tsx
│   │   ├── InventoryStatusChart.tsx
│   │   ├── TransactionTrendChart.tsx
│   │   ├── QuickStatsPanel.tsx
│   │   └── AlertBanner.tsx
│   ├── products/
│   │   ├── ProductsList.tsx
│   │   ├── AddProductModal.tsx
│   │   ├── EditProductModal.tsx
│   │   └── DeleteProductButton.tsx
│   ├── inventory/
│   │   ├── TransactionForm.tsx
│   │   ├── TransactionHistory.tsx
│   │   ├── QuickActionsPanel.tsx
│   │   ├── AdjustmentForm.tsx
│   │   └── DeleteTransactionButton.tsx
│   ├── alerts/
│   │   ├── AlertsList.tsx
│   │   └── AlertItem.tsx
│   ├── activity/
│   │   ├── ActivitySummaryCards.tsx
│   │   ├── ActivityChart.tsx
│   │   └── ActivityLog.tsx
│   └── settings/
│       ├── ProfileForm.tsx
│       └── ChangePasswordForm.tsx
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx                      # Redirect to login/dashboard
│   ├── auth/
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── sign-up/page.tsx
│   │   ├── sign-up-success/page.tsx
│   │   └── error/page.tsx
│   └── protected/
│       ├── layout.tsx                # Sidebar + auth check
│       ├── dashboard/page.tsx
│       ├── products/page.tsx
│       ├── inventory/page.tsx
│       ├── alerts/page.tsx
│       ├── activity/page.tsx
│       └── settings/page.tsx
│
├── proxy.ts                           # Route protection (Next.js 16)
└── PLAN.md                           # This file
```

---

## TypeScript Types

```typescript
// lib/types/index.ts

export interface Profile {
  id: string
  email: string
  name: string | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  user_id: string
  name: string
  category: string | null
  sku: string | null
  unit_price: number | null
  reorder_threshold: number
  created_at: string
  updated_at: string
}

export interface InventoryTransaction {
  id: string
  user_id: string
  product_id: string
  transaction_type: 'ingress' | 'egress'
  quantity: number
  notes: string | null
  transaction_date: string
  created_at: string
  // Joined fields
  product?: Product
}

export interface InventoryStatus {
  id: string
  user_id: string
  product_id: string
  current_quantity: number
  last_updated: string
  // Joined fields
  product?: Product
}

export interface Alert {
  id: string
  user_id: string
  product_id: string
  alert_type: 'low_stock' | 'expiry_warning'
  is_resolved: boolean
  created_at: string
  resolved_at: string | null
  // Joined fields
  product?: Product
}

export interface ActivityLog {
  id: string
  user_id: string
  action: string
  entity_type: string | null
  entity_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}

export interface DashboardStats {
  totalProducts: number
  totalItems: number
  lowStockCount: number
  recentTransactions: number
}

export interface ActivitySummary {
  period: 'daily' | 'weekly' | 'monthly'
  totalIngress: number
  totalEgress: number
  netChange: number
  transactionCount: number
}
```

---

## Navigation Structure

| Route | Page | Description |
|-------|------|-------------|
| `/` | Landing | Marketing page (signed out) / redirect to Overview (signed in) |
| `/auth/login` | Login | Email/password login |
| `/auth/sign-up` | Sign Up | User registration |
| `/protected/home` | Overview | KPIs, trend chart, needs restock, recent activity, top drinks |
| `/protected/inventory` | Inventory | Stock levels + product catalog management |
| `/protected/activity` | Activity | Summaries, chart; tabs for all activity, my transactions, my summary, team |
| `/protected/settings` | Settings | Profile, password, integrations (MCP) |

Recording a transaction is a global dialog (header, mobile +, ⌘K, restock buttons) rather than a page section.

---

## Success Criteria

- [ ] Users can register and login securely
- [ ] Users can add, edit, delete products
- [ ] Users can record inventory transactions (ingress/egress)
- [ ] Dashboard displays real-time inventory status with charts
- [ ] Alert system automatically flags low stock items
- [ ] Activity summaries show daily/weekly/monthly trends
- [ ] Full transaction history searchable and filterable
- [ ] Responsive design works on mobile and desktop
- [ ] All data isolated by user (RLS enforced)
- [ ] Application handles errors gracefully

---

## Notes

- **Email Confirmation:** Disable in Supabase settings during development for faster testing
- **RLS:** All tables use Row Level Security - user_id must be passed on all operations
- **Triggers:** Database triggers handle inventory calculations and alert generation automatically
- **Mobile-First:** Design for mobile screens first, then enhance for desktop
