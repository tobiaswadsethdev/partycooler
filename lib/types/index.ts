// Domain types. Table/enum shapes come from the generated Supabase types
// (`npm run db:types`); view rows are re-declared here because PostgREST
// reports every view column as nullable.
import type { Database } from '@/lib/supabase/database.types'

type PublicSchema = Database['public']
type Table<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']

export type TransactionType = PublicSchema['Enums']['transaction_type']
export type StockStatus = PublicSchema['Enums']['stock_status']

export type Profile = Table<'profiles'>
export type Product = Table<'products'>
export type InventoryTransaction = Table<'inventory_transactions'>

/** Row of the `product_stock` view: a product with its live quantity. */
export interface ProductStock {
  id: string
  name: string
  category: string | null
  reorder_threshold: number
  quantity: number
  stock_status: StockStatus
}

/** A transaction with the product and the person who recorded it. */
export interface TransactionWithRelations extends InventoryTransaction {
  product: Pick<Product, 'id' | 'name' | 'category'> | null
  recorder: Pick<Profile, 'id' | 'name' | 'email'> | null
}

/** One point on a stock-in vs. stock-out chart. `egress` includes adjustments. */
export interface ChartPoint {
  date: string
  ingress: number
  egress: number
}

export type Period = 'daily' | 'weekly' | 'monthly'

export interface PeriodTotal {
  period: Period
  stockedIn: number
  taken: number
  adjusted: number
  transactionCount: number
}

/** A person, the Pant pool, or a deleted account — anyone stock is attributed to. */
export interface Contributor {
  key: string
  name: string
  email: string | null
  kind: 'user' | 'pant' | 'former'
}

export interface ContributionCell {
  stockedIn: number
  taken: number
  /** stockedIn − taken */
  net: number
}

export interface ContributionMatrix {
  contributors: Contributor[]
  products: Pick<Product, 'id' | 'name' | 'category'>[]
  /** contributor key → product id → totals */
  cells: Record<string, Record<string, ContributionCell>>
}

/** The current user's own totals for one product (excludes pant and adjustments). */
export interface MyContribution {
  productId: string
  productName: string
  category: string | null
  stockedIn: number
  taken: number
  net: number
  transactionCount: number
}
