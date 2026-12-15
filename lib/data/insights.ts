import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/session'
import { FORMER_MEMBER_LABEL, PANT_LABEL } from '@/lib/attribution'
import type { ChartPoint, ContributionMatrix, Contributor, MyContribution, Period, PeriodTotal } from '@/lib/types'

function dayLabel(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/** Stock in vs. stock out per UTC day for the last `days` days (empty days included). */
export async function getDailyTotals(days: number): Promise<ChartPoint[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('transaction_daily_totals', { p_days: days })
  if (error) throw new Error(`Failed to load daily totals: ${error.message}`)

  return (data ?? []).map((d) => ({
    date: dayLabel(d.day),
    ingress: d.stocked_in,
    egress: d.taken + d.adjusted,
  }))
}

/** Rolling totals for the last 24 hours, 7 days and 30 days. */
export async function getPeriodTotals(): Promise<Record<Period, PeriodTotal>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('transaction_period_totals')
  if (error) throw new Error(`Failed to load period totals: ${error.message}`)

  const empty = (period: Period): PeriodTotal => ({ period, stockedIn: 0, taken: 0, adjusted: 0, transactionCount: 0 })
  const totals: Record<Period, PeriodTotal> = { daily: empty('daily'), weekly: empty('weekly'), monthly: empty('monthly') }
  for (const row of data ?? []) {
    const period = row.period as Period
    totals[period] = {
      period,
      stockedIn: row.stocked_in,
      taken: row.taken,
      adjusted: row.adjusted,
      transactionCount: row.transaction_count,
    }
  }
  return totals
}

/**
 * Net contribution (stocked in − taken) per contributor and product. Pant-paid
 * restocks show up as their own "Pant" contributor; transactions by deleted
 * accounts are grouped under "Former member".
 */
export async function getContributionMatrix(): Promise<ContributionMatrix> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('contribution_totals')
    .select('user_id, is_pant, product_id, stocked_in, taken, net, product:products(id, name, category), profile:profiles(name, email)')
  if (error) throw new Error(`Failed to load team activity: ${error.message}`)

  const contributors = new Map<string, Contributor>()
  const products = new Map<string, ContributionMatrix['products'][number]>()
  const cells: ContributionMatrix['cells'] = {}

  for (const row of data ?? []) {
    if (!row.product) continue
    const contributor: Contributor = row.is_pant
      ? { key: 'pant', name: PANT_LABEL, email: null, kind: 'pant' }
      : row.user_id && row.profile
      ? { key: row.user_id, name: row.profile.name ?? row.profile.email, email: row.profile.email, kind: 'user' }
      : { key: 'former', name: FORMER_MEMBER_LABEL, email: null, kind: 'former' }

    contributors.set(contributor.key, contributor)
    products.set(row.product.id, row.product)
    // Several view rows can fold into one contributor (e.g. Pant restocks recorded by different people).
    const byProduct = (cells[contributor.key] ??= {})
    const cell = (byProduct[row.product.id] ??= { stockedIn: 0, taken: 0, net: 0 })
    cell.stockedIn += row.stocked_in ?? 0
    cell.taken += row.taken ?? 0
    cell.net += row.net ?? 0
  }

  return {
    contributors: [...contributors.values()],
    products: [...products.values()],
    cells,
  }
}

/** The signed-in user's own totals per product, most active first. */
export async function getMyContributions(): Promise<MyContribution[]> {
  const user = await getCurrentUser()
  if (!user) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('contribution_totals')
    .select('product_id, stocked_in, taken, net, transaction_count, product:products(name, category)')
    .eq('user_id', user.id)
    // Pant-paid restocks you recorded belong to the Pant pool, not to you.
    .eq('is_pant', false)
  if (error) throw new Error(`Failed to load your activity: ${error.message}`)

  return (data ?? [])
    .filter((row) => row.product && row.product_id)
    .map((row) => ({
      productId: row.product_id!,
      productName: row.product!.name,
      category: row.product!.category,
      stockedIn: row.stocked_in ?? 0,
      taken: row.taken ?? 0,
      net: row.net ?? 0,
      transactionCount: row.transaction_count ?? 0,
    }))
    .sort((a, b) => b.stockedIn + b.taken - (a.stockedIn + a.taken))
}
