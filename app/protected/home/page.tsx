import type { Metadata } from 'next'
import Link from 'next/link'
import { getProductStock } from '@/lib/data/products'
import { getRecentTransactions } from '@/lib/data/transactions'
import { getDailyTotals, getMyContributions, getPeriodTotals } from '@/lib/data/insights'
import { getCurrentProfile } from '@/lib/data/session'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/PageHeader'
import { RecordButton } from '@/components/record/RecordButton'
import { KpiCards } from '@/components/overview/KpiCards'
import { TransactionTrendChart } from '@/components/overview/TransactionTrendChart'
import { RestockList } from '@/components/overview/RestockList'
import { RecentActivity } from '@/components/overview/RecentActivity'
import { TopDrinks } from '@/components/overview/TopDrinks'

export const metadata: Metadata = { title: 'Overview' }

export default async function OverviewPage() {
  const [stock, periods, trend, recent, myContributions, profile] = await Promise.all([
    getProductStock(),
    getPeriodTotals(),
    getDailyTotals(14),
    getRecentTransactions(8),
    getMyContributions(),
    getCurrentProfile(),
  ])

  const firstName = profile?.name?.trim().split(/\s+/)[0]
  const stats = {
    totalProducts: stock.length,
    totalItems: stock.reduce((sum, p) => sum + Math.max(0, p.quantity), 0),
    lowStockCount: stock.filter((p) => p.stock_status !== 'ok').length,
    recentTransactions: periods.weekly.transactionCount,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        description="Here's what's happening in the fridge today."
        actions={
          <>
            <Button variant="outline" asChild className="hidden sm:inline-flex">
              <Link href="/protected/inventory">View inventory</Link>
            </Button>
            <RecordButton className="shadow-sm" />
          </>
        }
      />

      <KpiCards stats={stats} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2"><TransactionTrendChart data={trend} /></div>
        <div className="min-w-0"><RestockList items={stock} /></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2"><RecentActivity transactions={recent} /></div>
        <div className="min-w-0"><TopDrinks contributions={myContributions} /></div>
      </div>
    </div>
  )
}
