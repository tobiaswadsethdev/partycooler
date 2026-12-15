import { CupSoda } from 'lucide-react'
import { Panel } from '@/components/shared/Panel'
import type { MyContribution } from '@/lib/types'

export function TopDrinks({ contributions }: { contributions: MyContribution[] }) {
  const top = contributions
    .filter((c) => c.taken > 0)
    .sort((a, b) => b.taken - a.taken)
    .slice(0, 5)
  const max = top[0]?.taken ?? 1

  return (
    <Panel title="Your top drinks" description="What you take most often" className="h-full">
      {top.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <CupSoda className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Grab something from the fridge to get started.</p>
        </div>
      ) : (
        <ol className="space-y-4 px-5 py-4">
          {top.map((s, i) => (
            <li key={s.productId} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-4 font-mono text-xs text-muted-foreground">{i + 1}</span>
                  <span className="truncate font-medium">{s.productName}</span>
                </span>
                <span className="tabular-nums text-muted-foreground">{s.taken}</span>
              </div>
              <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-chart-3"
                  style={{ width: `${Math.max(6, Math.round((s.taken / max) * 100))}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
