import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ArrowRight, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/shared/Panel'
import { iconTone, transactionTypeMeta } from '@/components/shared/TransactionType'
import { cn } from '@/lib/utils'
import { attributedTo } from '@/lib/attribution'
import type { TransactionType, TransactionWithRelations } from '@/lib/types'

const VERB: Record<TransactionType, string> = {
  ingress: 'restocked',
  egress: 'took',
  adjustment: 'adjusted',
}

export function RecentActivity({ transactions }: { transactions: TransactionWithRelations[] }) {
  return (
    <Panel
      title="Recent activity"
      description="Latest movements across the team"
      className="h-full"
      action={
        <Button variant="ghost" size="sm" asChild className="-my-1 -mr-2 text-muted-foreground">
          <Link href="/protected/activity">
            View all <ArrowRight />
          </Link>
        </Button>
      }
    >
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <Inbox className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No transactions yet.</p>
        </div>
      ) : (
        <ul className="divide-y">
          {transactions.map((t) => {
            const meta = transactionTypeMeta(t.transaction_type)
            const who = attributedTo(t)
            return (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', iconTone[meta.tone])}>
                  <meta.Icon className="size-4" />
                </div>
                <p className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-medium">{who}</span>{' '}
                  <span className="text-muted-foreground">{VERB[t.transaction_type]}</span>{' '}
                  <span className="tabular-nums">{t.quantity} ×</span>{' '}
                  <span className="font-medium">{t.product?.name ?? 'a product'}</span>
                </p>
                <time
                  dateTime={t.transaction_date}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {formatDistanceToNow(new Date(t.transaction_date), { addSuffix: true })}
                </time>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
