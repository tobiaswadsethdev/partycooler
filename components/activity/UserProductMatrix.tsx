'use client'

import { useMemo, useState } from 'react'
import { Recycle, UserX } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn, initials } from '@/lib/utils'
import type { ContributionCell, ContributionMatrix, Contributor } from '@/lib/types'

type Metric = 'net' | 'taken' | 'stockedIn'

const METRICS: { value: Metric; label: string }[] = [
  { value: 'net', label: 'Net balance' },
  { value: 'taken', label: 'Taken' },
  { value: 'stockedIn', label: 'Stocked in' },
]

/*
 * Heat encoding (see DESIGN.md → Heat tables). Net is diverging: indigo =
 * stocked in more than taken, orange = took more, zero = plain surface.
 * Taken / Stocked in are sequential in the matching single hue. Four equal
 * tint steps per arm on a square-root scale; values always printed in text ink.
 */
const STEPS = [14, 26, 40, 55]

function tint(value: number, max: number, metric: Metric): string | undefined {
  if (!value || !max) return undefined
  // Square-root scale: one heavy outlier shouldn't flatten every other cell into the lightest step.
  const level = Math.min(STEPS.length, Math.max(1, Math.ceil(Math.sqrt(Math.abs(value) / max) * STEPS.length)))
  const hue =
    metric === 'taken' ? 'var(--diverge-neg)'
    : metric === 'stockedIn' ? 'var(--diverge-pos)'
    : value > 0 ? 'var(--diverge-pos)' : 'var(--diverge-neg)'
  return `color-mix(in oklch, ${hue} ${STEPS[level - 1]}%, var(--card))`
}

function format(value: number, metric: Metric) {
  if (metric === 'net' && value > 0) return `+${value}`
  if (value < 0) return `−${Math.abs(value)}`
  return String(value)
}

const EMPTY: ContributionCell = { stockedIn: 0, taken: 0, net: 0 }

function sumCells(cells: ContributionCell[]): ContributionCell {
  return cells.reduce(
    (acc, c) => ({ stockedIn: acc.stockedIn + c.stockedIn, taken: acc.taken + c.taken, net: acc.net + c.net }),
    EMPTY
  )
}

function ContributorAvatar({ contributor }: { contributor: Contributor }) {
  const base = 'flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold'
  if (contributor.kind === 'pant') {
    return <div className={cn(base, 'bg-success/10 text-success')}><Recycle className="size-3.5" /></div>
  }
  if (contributor.kind === 'former') {
    return <div className={cn(base, 'bg-muted text-muted-foreground')}><UserX className="size-3.5" /></div>
  }
  return <div className={cn(base, 'bg-primary/10 text-primary')}>{initials(contributor.name, contributor.email ?? '')}</div>
}

const SUBTITLE: Record<Contributor['kind'], string | null> = {
  user: null,
  pant: 'Bottle-deposit restocks',
  former: 'Deleted accounts',
}

function HeatCell({
  cell,
  metric,
  max,
  title,
}: {
  cell: ContributionCell
  metric: Metric
  max: number
  title: string
}) {
  const value = cell[metric]
  if (!cell.stockedIn && !cell.taken) {
    return <span className="block py-1.5 text-center text-muted-foreground/50" aria-label={`${title}: no activity`}>·</span>
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label={`${title}: stocked in ${cell.stockedIn}, taken ${cell.taken}, net ${format(cell.net, 'net')}`}
          className="block cursor-default rounded-md py-1.5 text-center font-medium tabular-nums outline-none transition-shadow hover:ring-2 hover:ring-ring/40 focus-visible:ring-2 focus-visible:ring-ring"
          style={{ backgroundColor: tint(value, max, metric) }}
        >
          {value === 0 ? <span className="text-muted-foreground">0</span> : format(value, metric)}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="px-3 py-2">
        <div className="text-sm font-semibold tabular-nums">{format(cell.net, 'net')} net</div>
        <div className="text-[11px] opacity-80">{title}</div>
        <div className="mt-1 text-[11px] tabular-nums opacity-80">
          Stocked in {cell.stockedIn} · Took {cell.taken}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

function ScaleLegend({ metric }: { metric: Metric }) {
  const swatch = (hue: string, step: number) => (
    <span
      key={`${hue}-${step}`}
      className="h-3 w-4 rounded-[3px]"
      style={{ backgroundColor: `color-mix(in oklch, ${hue} ${step}%, var(--card))` }}
    />
  )
  if (metric === 'net') {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Took more</span>
        <span className="flex gap-0.5">{[...STEPS].reverse().map((s) => swatch('var(--diverge-neg)', s))}</span>
        <span className="h-3 w-4 rounded-[3px] border bg-card" title="Even" />
        <span className="flex gap-0.5">{STEPS.map((s) => swatch('var(--diverge-pos)', s))}</span>
        <span>Stocked in more</span>
      </div>
    )
  }
  const hue = metric === 'taken' ? 'var(--diverge-neg)' : 'var(--diverge-pos)'
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <span>Fewer</span>
      <span className="flex gap-0.5">{STEPS.map((s) => swatch(hue, s))}</span>
      <span>More</span>
    </div>
  )
}

export function UserProductMatrix({ data }: { data: ContributionMatrix }) {
  const [metric, setMetric] = useState<Metric>('net')
  const { contributors, products, cells } = data

  const cellFor = (key: string, productId: string) => cells[key]?.[productId] ?? EMPTY
  const rowTotal = (key: string) => sumCells(products.map((p) => cellFor(key, p.id)))
  const columnTotal = (productId: string) => sumCells(contributors.map((c) => cellFor(c.key, productId)))

  // Most active products first; people by the selected metric, then Pant, then former members.
  const sortedProducts = useMemo(
    () =>
      [...products].sort((a, b) => {
        const ta = columnTotal(a.id), tb = columnTotal(b.id)
        return tb.stockedIn + tb.taken - (ta.stockedIn + ta.taken) || a.name.localeCompare(b.name)
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  )
  const sortedContributors = useMemo(() => {
    const order = { user: 0, pant: 1, former: 2 }
    return [...contributors].sort(
      (a, b) =>
        order[a.kind] - order[b.kind] ||
        rowTotal(b.key)[metric] - rowTotal(a.key)[metric] ||
        a.name.localeCompare(b.name)
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, metric])

  const max = useMemo(() => {
    let m = 0
    for (const c of contributors) for (const p of products) m = Math.max(m, Math.abs(cellFor(c.key, p.id)[metric]))
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, metric])

  if (contributors.length === 0 || products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center text-sm text-muted-foreground">
        No activity data available yet.
      </div>
    )
  }

  const grand = sumCells(sortedContributors.map((c) => rowTotal(c.key)))
  const firstNonUser = sortedContributors.findIndex((c) => c.kind !== 'user')

  return (
    <TooltipProvider delayDuration={100}>
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Matrix metric" className="flex w-fit items-center gap-1 rounded-lg bg-muted p-1">
            {METRICS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={metric === value}
                onClick={() => setMetric(value)}
                className={cn(
                  'h-7 rounded-md px-2.5 text-xs font-medium transition-all',
                  metric === value ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <ScaleLegend metric={metric} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-20 min-w-[200px] border-b border-r bg-muted px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Contributor
                </th>
                {sortedProducts.map((p) => (
                  <th
                    key={p.id}
                    scope="col"
                    className="min-w-[84px] max-w-[120px] border-b bg-muted/40 px-1.5 py-2.5 text-center align-bottom font-medium"
                    title={p.category ? `${p.name} · ${p.category}` : p.name}
                  >
                    <div className="truncate text-xs text-foreground">{p.name}</div>
                    {p.category && <div className="truncate text-[10px] font-normal text-muted-foreground">{p.category}</div>}
                  </th>
                ))}
                <th className="min-w-[84px] border-b border-l bg-muted px-3 py-3 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedContributors.map((c, i) => {
                const total = rowTotal(c.key)
                const subtitle = SUBTITLE[c.kind]
                return (
                  <tr key={c.key} className="group">
                    <th
                      scope="row"
                      className={cn(
                        'sticky left-0 z-10 whitespace-nowrap border-r bg-card px-4 py-2 text-left font-medium transition-colors group-hover:bg-muted',
                        i === firstNonUser && i > 0 && 'border-t-2 border-t-border'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <ContributorAvatar contributor={c} />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">{c.name}</span>
                          {subtitle && <span className="text-xs font-normal text-muted-foreground">{subtitle}</span>}
                        </div>
                      </div>
                    </th>
                    {sortedProducts.map((p) => (
                      <td
                        key={p.id}
                        className={cn('p-[3px] transition-colors group-hover:bg-muted/40', i === firstNonUser && i > 0 && 'border-t-2 border-t-border')}
                      >
                        <HeatCell cell={cellFor(c.key, p.id)} metric={metric} max={max} title={`${c.name} · ${p.name}`} />
                      </td>
                    ))}
                    <td
                      className={cn(
                        'border-l bg-muted/30 px-3 py-2 text-center font-semibold tabular-nums transition-colors group-hover:bg-muted/60',
                        i === firstNonUser && i > 0 && 'border-t-2 border-t-border'
                      )}
                    >
                      {format(total[metric], metric)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-t bg-muted px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
                >
                  {metric === 'net' ? 'Net stock change' : 'Total'}
                </th>
                {sortedProducts.map((p) => (
                  <td key={p.id} className="border-t bg-muted/40 px-1.5 py-3 text-center font-semibold tabular-nums">
                    {format(columnTotal(p.id)[metric], metric)}
                  </td>
                ))}
                <td className="border-l border-t bg-muted px-3 py-3 text-center font-semibold tabular-nums">
                  {format(grand[metric], metric)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </TooltipProvider>
  )
}
