import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { ProductStock } from '@/lib/types'

/** Every product with its live quantity and stock status, sorted by name. */
export const getProductStock = cache(async (): Promise<ProductStock[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('product_stock')
    .select('id, name, category, reorder_threshold, quantity, stock_status')
    .order('name')

  if (error) throw new Error(`Failed to load stock: ${error.message}`)

  return (data ?? []).map((row) => ({
    id: row.id!,
    name: row.name!,
    category: row.category,
    reorder_threshold: row.reorder_threshold ?? 0,
    quantity: row.quantity ?? 0,
    stock_status: row.stock_status ?? 'out',
  }))
})
