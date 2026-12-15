'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/session'
import type { ActionResult } from '@/lib/actions/result'

const productSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  category: z.string().trim().optional(),
  reorder_threshold: z.coerce.number().int().min(0).default(5),
})

export type ProductFormValues = z.infer<typeof productSchema>

// Product names are unique on lower(trim(name)) (idx_products_name_unique).
// Surface that as plain language rather than the raw constraint violation.
function productErrorMessage(error: { code?: string; message: string }): string {
  return error.code === '23505' ? 'A product with that name already exists' : error.message
}

export async function createProduct(values: ProductFormValues): Promise<ActionResult> {
  const parsed = productSchema.safeParse(values)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('products').insert({
    user_id: user.id,
    name: parsed.data.name,
    category: parsed.data.category || null,
    reorder_threshold: parsed.data.reorder_threshold,
  })

  if (error) return { success: false, error: productErrorMessage(error) }

  revalidatePath('/protected', 'layout')
  return { success: true }
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<ActionResult> {
  const parsed = productSchema.safeParse(values)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  // updated_at is maintained by the trg_products_updated_at trigger.
  const supabase = await createClient()
  const { error } = await supabase
    .from('products')
    .update({
      name: parsed.data.name,
      category: parsed.data.category || null,
      reorder_threshold: parsed.data.reorder_threshold,
    })
    .eq('id', id)

  if (error) return { success: false, error: productErrorMessage(error) }

  revalidatePath('/protected', 'layout')
  return { success: true }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('products').delete().eq('id', id)

  if (error) return { success: false, error: error.message }

  revalidatePath('/protected', 'layout')
  return { success: true }
}
