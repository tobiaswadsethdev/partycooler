import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, CalendarDays, CalendarRange, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { StatCard } from '@/components/shared/StatCard'
import { cn } from '@/lib/utils'
import type { Period, PeriodTotal } from '@/lib/types'

const PERIODS: Record<Period, { label: string; icon: typeof CalendarDays }> = {
  daily: { label: 'Last 24 hours', icon: CalendarClock },
  weekly: { label: 'Last 7 days', icon: CalendarDays },
  monthly: { label: 'Last 30 days', icon: CalendarRange },
}

function SummaryCard({ total }: { total: PeriodTotal }) {
  const { label, icon } = PERIODS[total.period]
  // Adjustments remove stock too, so they count towards "out".
  const out = total.taken + total.adjusted
  const net = total.stockedIn - out
  const NetIcon = net > 0 ? TrendingUp : net < 0 ? TrendingDown : Minus
  const netTone =
    net > 0 ? 'bg-success/10 text-success' : net < 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'

  return (
    <StatCard
      label={label}
      icon={icon}
      value={
        <span className="flex items-baseline gap-2">
          {total.transactionCount}
          <span className="text-sm font-normal text-muted-foreground">transactions</span>
        </span>
      }
    >
      <div className="mt-4 flex items-center gap-3 border-t pt-3 text-sm">
        <span className="inline-flex items-center gap-1 tabular-nums font-medium text-success">
          <ArrowDownToLine className="size-3.5" />+{total.stockedIn}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums font-medium text-destructive">
          <ArrowUpFromLine className="size-3.5" />-{out}
        </span>
        <span className={cn('ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums', netTone)}>
          <NetIcon className="size-3" />
          {net > 0 ? '+' : ''}{net} net
        </span>
      </div>
    </StatCard>
  )
}

export function ActivitySummaryCards({ totals }: { totals: Record<Period, PeriodTotal> }) {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
      <SummaryCard total={totals.daily} />
      <SummaryCard total={totals.weekly} />
      <SummaryCard total={totals.monthly} />
    </div>
  )
}
