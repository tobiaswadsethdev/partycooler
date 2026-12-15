import { ArrowDownToLine, ArrowUpFromLine, Boxes, Package, PackageSearch } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Static, decorative mock of the app used on the landing and auth pages.
 * Purely presentational — no data fetching.
 */
const STOCK = [
  { name: 'Pepsi Max', category: 'Soda', qty: 24, pct: 80, tone: 'bg-success' },
  { name: 'Coca-Cola Zero', category: 'Soda', qty: 11, pct: 45, tone: 'bg-success' },
  { name: 'Loka Citron', category: 'Water', qty: 3, pct: 12, tone: 'bg-warning' },
  { name: 'Red Bull', category: 'Energy', qty: 0, pct: 0, tone: 'bg-destructive' },
]

const BARS = [38, 52, 30, 64, 48, 72, 58, 80, 46, 66, 90, 62]

export function ProductPreview({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'overflow-hidden rounded-2xl border bg-card/80 shadow-2xl shadow-primary/10 ring-1 ring-black/5 backdrop-blur',
        className
      )}
    >
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 border-b bg-muted/40 px-4 py-3">
        <span className="size-2.5 rounded-full bg-destructive/60" />
        <span className="size-2.5 rounded-full bg-warning/70" />
        <span className="size-2.5 rounded-full bg-success/60" />
        <span className="ml-3 rounded-md bg-background/80 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          partycooler.app/dashboard
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Products', value: '18', icon: Package, tone: 'text-primary bg-primary/10' },
            { label: 'In stock', value: '142', icon: Boxes, tone: 'text-success bg-success/10' },
            { label: 'Low stock', value: '2', icon: PackageSearch, tone: 'text-destructive bg-destructive/10' },
          ].map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="rounded-xl border bg-background/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
                <span className={cn('flex size-5 items-center justify-center rounded-md', tone)}>
                  <Icon className="size-3" />
                </span>
              </div>
              <div className="mt-1.5 text-lg font-semibold tabular-nums">{value}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-background/60 p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="font-medium text-foreground">Consumption · 12 weeks</span>
            <span className="flex items-center gap-2">
              <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-primary" />Stock out</span>
            </span>
          </div>
          <div className="flex h-20 items-end gap-1.5">
            {BARS.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-[3px] bg-gradient-to-t from-primary/50 to-primary"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        <div className="divide-y rounded-xl border bg-background/60">
          {STOCK.map((row) => (
            <div key={row.name} className="flex items-center gap-3 px-3 py-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-[9px] font-semibold text-primary">
                {row.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-medium">{row.name}</div>
                <div className="text-[9px] text-muted-foreground">{row.category}</div>
              </div>
              <div className="h-1 w-14 overflow-hidden rounded-full bg-muted">
                <div className={cn('h-full rounded-full', row.tone)} style={{ width: `${row.pct}%` }} />
              </div>
              <span className="w-6 text-right text-[11px] font-semibold tabular-nums">{row.qty}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-destructive py-2 text-[11px] font-medium text-white">
            <ArrowUpFromLine className="size-3" /> Record stock out
          </div>
          <div className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-[11px] font-medium">
            <ArrowDownToLine className="size-3" /> Stock in
          </div>
        </div>
      </div>
    </div>
  )
}
