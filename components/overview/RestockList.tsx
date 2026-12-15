import { CheckCircle2, PackagePlus } from 'lucide-react'
import { Panel } from '@/components/shared/Panel'
import { StatusPill } from '@/components/shared/StatusPill'
import { RecordButton } from '@/components/record/RecordButton'
import type { ProductStock } from '@/lib/types'

export function RestockList({ items }: { items: ProductStock[] }) {
  const lowStock = items
    .filter((i) => i.stock_status !== 'ok')
    .sort((a, b) => a.quantity - b.quantity)

  return (
    <Panel
      title="Needs restock"
      description={lowStock.length ? `${lowStock.length} at or below reorder level` : 'At or below reorder level'}
      className="h-full"
    >
      {lowStock.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="size-5" />
          </div>
          <p className="text-sm font-medium">All stocked up</p>
          <p className="text-xs text-muted-foreground">Every product is above its reorder threshold.</p>
        </div>
      ) : (
        <ul className="divide-y">
          {lowStock.slice(0, 6).map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {item.quantity} left · reorder at {item.reorder_threshold}
                </p>
              </div>
              {item.stock_status === 'out' ? (
                <StatusPill tone="destructive" dot>Out</StatusPill>
              ) : (
                <StatusPill tone="warning" dot>Low</StatusPill>
              )}
              <RecordButton
                productId={item.id}
                transactionType="ingress"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-primary"
                aria-label={`Restock ${item.name}`}
              >
                <PackagePlus />
              </RecordButton>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
