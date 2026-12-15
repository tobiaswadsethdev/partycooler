import type { TransactionWithRelations } from '@/lib/types'

export const PANT_LABEL = 'Pant'
export const FORMER_MEMBER_LABEL = 'Former member'

/**
 * Who a transaction counts towards. Pant-paid restocks belong to the Pant
 * pool, never to whoever recorded them — the same rule as the
 * `contribution_totals` view.
 */
export function attributedTo(t: Pick<TransactionWithRelations, 'paid_by_pant' | 'recorder'>): string {
  if (t.paid_by_pant) return PANT_LABEL
  if (!t.recorder) return FORMER_MEMBER_LABEL
  return t.recorder.name ?? t.recorder.email
}
