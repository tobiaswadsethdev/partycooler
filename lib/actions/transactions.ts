'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/session'
import type { ActionResult } from '@/lib/actions/result'

const transactionSchema = z
  .object({
    product_id: z.string().uuid('Please select a product'),
    transaction_type: z.enum(['ingress', 'egress', 'adjustment']),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
    paid_by_pant: z.boolean().optional().default(false),
    notes: z.string().trim().max(500, 'Notes must be 500 characters or fewer').optional(),
  })
  // Mirrors the inventory_transactions_pant_ingress_only constraint.
  .refine((v) => !v.paid_by_pant || v.transaction_type === 'ingress', {
    message: 'Only restocks can be paid by pant',
    path: ['paid_by_pant'],
  })

export type TransactionFormValues = z.input<typeof transactionSchema>

export async function createTransaction(values: TransactionFormValues): Promise<ActionResult> {
  const parsed = transactionSchema.safeParse(values)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('inventory_transactions').insert({
    user_id: user.id,
    product_id: parsed.data.product_id,
    transaction_type: parsed.data.transaction_type,
    quantity: parsed.data.quantity,
    paid_by_pant: parsed.data.paid_by_pant,
    notes: parsed.data.notes || null,
  })

  if (error) return { success: false, error: error.message }

  revalidatePath('/protected', 'layout')
  return { success: true }
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  // RLS (transactions_delete_own) only lets users delete their own rows, so a
  // foreign or already-deleted id simply matches nothing.
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('inventory_transactions')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) return { success: false, error: error.message }
  if (!data?.length) return { success: false, error: 'Transaction not found, or it is not yours to delete' }

  revalidatePath('/protected', 'layout')
  return { success: true }
}
