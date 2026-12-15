# Partycooler

Real-time inventory management for drinks and refrigeration systems. Built with Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, and Supabase.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + shadcn/ui + Tailwind CSS 4 |
| Database | Supabase PostgreSQL (migrations via Supabase CLI) |
| Auth | Supabase Auth (email/password) |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| Notifications | Sonner |

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env.local` file at the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-publishable-key
```

> Supabase now uses **publishable keys** (prefixed `sb_publishable_`). Do not use the older anon key variable name.

### 3. Set up the database

The schema lives in versioned migrations under [`supabase/migrations/`](./supabase/migrations) and is managed with the Supabase CLI (installed as a dev dependency).

**Local development** (requires Docker):

```bash
npm run db:start   # local Postgres + Auth + API; prints the URL and publishable key for .env.local
npm run db:reset   # re-apply all migrations + supabase/seed.sql
```

The seed creates two demo accounts, `alice@example.com` and `bob@example.com` (password `partycooler`), with five products and 30 days of history.

**A new hosted project:**

```bash
npx supabase link --project-ref <project-ref>
npm run db:push
```

**The existing production database** (set up from the old `scripts/*.sql` files) already matches the baseline migration — mark it as applied rather than running it, then push the rest:

```bash
npx supabase link --project-ref <project-ref>
npx supabase migration repair --status applied 20260325000000 --remote --yes   # record only, no schema change
npx supabase migration list --remote                                         # baseline must show as applied
npm run db:push -- --yes                                                       # applies 20261215120000_db_layer_cleanup.sql
```

The Supabase CLI targets the local stack unless you pass `--remote` (`db:push` includes it); hosted changes also need `--yes`. **Run the repair first** — otherwise `db push` tries to apply the baseline to a database that already has those tables. The cleanup migration is backwards compatible with the previous app version, so apply it **before** deploying the new app. The baseline was verified against a schema dump of production; the cleanup migration was dry-run against that shape locally. (Without the CLI you can paste the migration file into the SQL editor instead.)

**After any schema change**, regenerate the TypeScript types: `npm run db:types` (writes `lib/supabase/database.types.ts` from the local database).

> **Tip:** Disable email confirmation in Supabase Auth settings during development for faster testing.

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — signed-out visitors see the marketing landing page; signed-in users go straight to the Overview.

---

## Project Structure

```
partycooler/
├── app/
│   ├── api/mcp/                  # Remote MCP server endpoint (Streamable HTTP)
│   ├── page.tsx                  # Marketing landing (signed out) / redirect to Overview (signed in)
│   ├── auth/                     # Split-screen login, sign-up, success, error pages
│   ├── oauth/consent/            # OAuth 2.1 consent page (MCP authorization)
│   ├── .well-known/              # OAuth protected resource metadata (RFC 9728)
│   └── protected/                # App: home (Overview), inventory, activity, settings
├── components/
│   ├── ui/                       # shadcn/ui primitives
│   ├── brand/                    # Logo, LogoMark
│   ├── marketing/                # ProductPreview (decorative app mock for landing/auth)
│   ├── auth/                     # AuthHeader, AuthFooter, FormError
│   ├── layout/                   # AppSidebar, Header, MobileNav, CommandMenu (⌘K), UserMenu, ThemeToggle, nav.ts
│   ├── record/                   # RecordTransactionProvider (global dialog), RecordButton
│   ├── shared/                   # PageHeader, Panel, StatCard, StatusPill, DataTable, SearchInput, UnderlineTabs, …
│   ├── overview/                 # KpiCards, TransactionTrendChart, RestockList, RecentActivity, TopDrinks
│   ├── inventory/                # InventoryTable, TransactionForm, DeleteTransactionButton
│   ├── products/                 # AddProductModal, EditProductModal, DeleteProductButton, ProductForm
│   ├── activity/                 # ActivitySummaryCards, ActivityChart, TransactionsTable, UserProductSummaryTable, UserProductMatrix
│   └── settings/                 # ProfileForm, ChangePasswordForm, CopyField
├── lib/
│   ├── supabase/                 # Typed browser/server clients + generated database.types.ts
│   ├── data/                     # Server-only, request-cached reads (session, products, transactions, insights)
│   ├── actions/                  # Server Actions — mutations only (products, transactions, profile)
│   ├── attribution.ts            # attributedTo(): Pant / person / former member
│   ├── mcp/                      # MCP tool implementations (consume_drink, list_drinks)
│   └── types/                    # TypeScript interfaces
├── supabase/
│   ├── config.jsonc              # Local stack config (OAuth server enabled for MCP)
│   ├── migrations/               # Versioned schema: baseline + cleanup
│   └── seed.sql                  # Local demo data (db:reset)
├── proxy.ts                      # Route protection (Next.js 16 proxy convention)
├── PLAN.md                       # Implementation roadmap
└── DESIGN.md                     # Design system specification
```

---

## Implementation Status

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Foundation & Authentication | ✅ Complete |
| 2 | Product Management (CRUD) | ✅ Complete |
| 3 | Inventory Tracking | ✅ Complete |
| 4 | Dashboard & Visualization | ✅ Complete |
| 5 | Alerts System | ❌ Removed |
| 6 | Activity Summary | ✅ Complete |
| 7 | Polish & Optimization | ✅ Complete |
| 8 | Settings & Dark Mode | ✅ Complete |
| 9 | Delete Own Transactions | ✅ Complete |
| 10 | Stock Diff Adjustment | ✅ Complete |
| 11 | Change Password | ✅ Complete |
| 12 | My contributions by product (on Activity page) | ✅ Complete |
| 13 | Pant payment attribution for stock-in | ✅ Complete |
| 14 | Homepage/Dashboard redesign | ✅ Complete |
| 15 | My Transactions + Activity delete | ✅ Complete |
| 16 | MCP server for drink consumption | ✅ Complete |
| 17 | Merge duplicate products + unique product names | ✅ Complete |
| 18 | SaaS UI redesign + dependency upgrades | ✅ Complete |
| 19 | DB layer cleanup (migrations, views, typed data layer, pant attribution) | ✅ Complete |

---

## Navigation

| Route | Description |
|-------|-------------|
| `/` | Marketing landing page (signed out) or redirect to Overview (signed in) |
| `/auth/login` | Email/password sign-in (supports `?next=` return path) |
| `/auth/sign-up` | User registration |
| `/oauth/consent` | OAuth 2.1 consent page for MCP clients |
| `/api/mcp/mcp` | Remote MCP server endpoint (Streamable HTTP, OAuth-protected) |
| `/protected/home` | **Overview** — KPIs, 14-day trend, needs-restock list, recent team activity, your top drinks |
| `/protected/inventory` | **Inventory** — stock levels + product catalog in one table (status filters, category filter, search, inline restock/edit/delete, add product) |
| `/protected/activity` | **Activity** — period summaries, 30-day chart, tabs: All activity (delete own) · My transactions · My summary · Team matrix |
| `/protected/settings` | Profile, password, and Integrations (MCP server URL) |
| `/protected/dashboard`, `/protected/products` | Redirect to Overview / Inventory (pages consolidated) |

**Recording a transaction** is a global dialog, available everywhere: the header **Record** button, the mobile **+** button, ⌘K (including "Take a …" / "Restock …" quick-log commands) and the restock buttons on Overview and Inventory.

---

## Key Design Decisions

- **Shared inventory** — one fridge for the whole team: everyone signed in sees all stock and history; `user_id` columns are for attribution, and RLS restricts writes (see [Database](#database)).
- **Database-side calculations** — stock is maintained by triggers, and every aggregate (KPIs, charts, team matrix) is a Postgres view or function — no unbounded row fetches into JavaScript.
- **Mobile-first** — inset sidebar on desktop, floating bottom navigation bar on mobile.
- **SaaS design system** — indigo brand on zinc neutrals, Geist type, shared primitives in `components/shared/`; see [`DESIGN.md`](./DESIGN.md).
- **Proxy convention** — Next.js 16 uses `proxy.ts` (not `middleware.ts`) with an exported `proxy` function.
- **Dark mode** — system-aware theme switching via `next-themes`; toggle in the header, user menu or ⌘K persists preference to localStorage.

---

## Database

| Object | Kind | Purpose |
|--------|------|---------|
| `profiles` | table | One row per auth user (name, email — email is kept in sync by trigger) |
| `products` | table | Catalog; names unique case-insensitively (`idx_products_name_unique`) |
| `inventory_transactions` | table | Every stock movement: `ingress` / `egress` / `adjustment` (enum), optional `notes`, `paid_by_pant` (ingress only) |
| `inventory_status` | table | Current quantity per product, maintained by trigger — never written by the app |
| `activity_logs` | table | Audit trail written by trigger, including deletions (`transaction_deleted`) — not read by the app |
| `product_stock` | view | Products + quantity + `stock_status` (`ok` / `low` / `out`) |
| `contribution_totals` | view | Stocked in / taken / net per recorder × product; rows with `is_pant` belong to the Pant pool |
| `transaction_daily_totals(days)` | function | Gap-filled per-day totals (UTC) for charts |
| `transaction_period_totals()` | function | Rolling 24h / 7d / 30d totals |

**Advisors** — `npx supabase db advisors` (add `--remote` for the linked project). Two warnings are expected: the product update/delete policies are intentionally open to every signed-in user (shared catalog). Also enable *leaked password protection* in the dashboard (Auth → Settings).

**Access model** — every table has RLS, and all policies apply to the `authenticated` role only. Everyone can read everything (the fridge is shared); users can only insert transactions as themselves and delete their own; products are editable by anyone signed in. Views use `security_invoker` and functions are `SECURITY INVOKER`, so RLS applies to them too. Only `SECURITY DEFINER` triggers write `inventory_status` and `activity_logs`.

**Pant attribution** — restocks paid with bottle-deposit money (`paid_by_pant`) are credited to **Pant**, never to the person who recorded them: they appear as a "Pant" contributor in the team matrix, are excluded from "My summary", and show "Pant · recorded by …" in transaction lists. The database rejects `paid_by_pant` on anything but a restock.

**App data layer** — reads live in [`lib/data/`](./lib/data) (`server-only`, request-cached with React `cache()` so the layout and page share queries); writes are Server Actions in [`lib/actions/`](./lib/actions). Both use the typed client from `lib/supabase/`, typed by the generated `database.types.ts`.

---

## MCP Server

The app hosts a remote [MCP](https://modelcontextprotocol.io) server at `/api/mcp/mcp` (Streamable HTTP), so AI assistants can record drink consumption. Nothing to install — users add the deployment URL as a connector in their MCP client and sign in with their existing Partycooler account. The exact URL is shown (with a copy button) under **Settings → Integrations**.

Built on `mcp-handler` 2.x and MCP SDK v2 (`@modelcontextprotocol/server`): serves the 2026-07-28 spec statelessly and falls back to 2025-era Streamable HTTP for older clients. The legacy HTTP+SSE transport is no longer served.

| Tool | Description |
|------|-------------|
| `consume_drink` | Record that the signed-in user consumed a drink (`drink`, optional `quantity`). Creates an `egress` transaction attributed to the authenticated caller. |
| `list_drinks` | List all drinks with current stock levels. |

**Authentication** is OAuth 2.1 with Supabase Auth as the authorization server: the MCP client discovers it via the RFC 9728 metadata at `/.well-known/oauth-protected-resource`, registers itself dynamically, and sends the user through a browser sign-in + consent flow (`/oauth/consent`). Every request then carries the caller's own Supabase access token, so tools run under their identity and RLS.

**Scope** — tools act only for the authenticated caller. `consume_drink` takes the user id from the verified bearer token and never from tool arguments, so an MCP client cannot record consumption against someone else's account. The `transactions_insert_own` RLS policy enforces the same rule in the database.

**One-time Supabase setup:**

1. Enable the OAuth 2.1 server: Dashboard → Authentication → OAuth Server (or `[auth.oauth_server] enabled = true` in `config.toml`).
2. Set the authorization URL path to `/oauth/consent` (the consent page ships with this app).

---

## Documentation

- [`PLAN.md`](./PLAN.md) — Full implementation plan with SQL schemas, component list, and phase breakdown.
- [`DESIGN.md`](./DESIGN.md) — Design system: colors, typography, spacing, component patterns, accessibility rules.
