import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/session'
import type { TransactionWithRelations } from '@/lib/types'

const WITH_RELATIONS = '*, product:products(id, name, category), recorder:profiles(id, name, email)' as const

/** Latest transactions across the whole team, newest first. */
export async function getRecentTransactions(limit = 100): Promise<TransactionWithRelations[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('inventory_transactions')
    .select(WITH_RELATIONS)
    .order('transaction_date', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`Failed to load transactions: ${error.message}`)
  return data ?? []
}

/** Transactions recorded by the signed-in user, newest first. */
export async function getMyTransactions(limit = 100): Promise<TransactionWithRelations[]> {
  const user = await getCurrentUser()
  if (!user) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('inventory_transactions')
    .select(WITH_RELATIONS)
    .eq('user_id', user.id)
    .order('transaction_date', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`Failed to load your transactions: ${error.message}`)
  return data ?? []
}
