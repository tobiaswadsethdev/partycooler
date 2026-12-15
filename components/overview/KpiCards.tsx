import { Package, Boxes, ArrowLeftRight, PackageSearch } from 'lucide-react'
import { StatCard } from '@/components/shared/StatCard'
export interface OverviewStats {
  totalProducts: number
  totalItems: number
  lowStockCount: number
  recentTransactions: number
}

interface KpiCardsProps {
  stats: OverviewStats
}

export function KpiCards({ stats }: KpiCardsProps) {
  const lowStock = stats.lowStockCount > 0

  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      <StatCard label="Total products" value={stats.totalProducts} icon={Package} hint="in your catalog" />
      <StatCard label="Items in stock" value={stats.totalItems} icon={Boxes} hint="across all products" tone="success" />
      <StatCard
        label="Low stock"
        value={stats.lowStockCount}
        icon={PackageSearch}
        hint={lowStock ? 'products need a reorder' : 'everything is stocked'}
        tone={lowStock ? 'destructive' : 'default'}
      />
      <StatCard
        label="Transactions"
        value={stats.recentTransactions}
        icon={ArrowLeftRight}
        hint="in the last 7 days"
      />
    </div>
  )
}
