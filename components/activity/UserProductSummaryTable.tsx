'use client'

import { useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, UserCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, EmptyMedia, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { DataCard, EmptyRow, bodyRowClass, headRowClass } from '@/components/shared/DataTable'
import { SearchInput } from '@/components/shared/SearchInput'
import { ShowMore } from '@/components/shared/ShowMore'
import { cn } from '@/lib/utils'
import type { MyContribution } from '@/lib/types'

interface UserProductSummaryTableProps {
  summaries: MyContribution[]
}

const PAGE_SIZE = 20

function NetChangeCell({ value }: { value: number }) {
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 tabular-nums font-semibold',
        value > 0 ? 'text-success' : value < 0 ? 'text-destructive' : 'text-muted-foreground'
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      {value > 0 ? `+${value}` : value}
    </span>
  )
}

export function UserProductSummaryTable({ summaries }: UserProductSummaryTableProps) {
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const filtered = summaries.filter((s) => {
    const q = search.toLowerCase()
    return s.productName.toLowerCase().includes(q) || (s.category ?? '').toLowerCase().includes(q)
  })

  if (summaries.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card/50">
        <EmptyMedia variant="icon"><UserCircle /></EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>No activity yet</EmptyTitle>
          <EmptyDescription>
            Your stock in and stock out totals will appear here once you record transactions. Pant-paid restocks count towards Pant, not you.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const visible = filtered.slice(0, visibleCount)
  const hasMore = filtered.length > visibleCount

  return (
    <div className="space-y-3">
      <SearchInput
        placeholder="Search by product or category…"
        aria-label="Search products"
        value={search}
        onValueChange={(v) => { setSearch(v); setVisibleCount(PAGE_SIZE) }}
      />

      <DataCard>
        {/* Desktop table */}
        <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow className={headRowClass}>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">My stock in</TableHead>
                <TableHead className="text-right">My stock out</TableHead>
                <TableHead className="text-right">My net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <EmptyRow colSpan={5}>No products match your search.</EmptyRow>
              ) : (
                visible.map((s) => (
                  <TableRow key={s.productId} className={bodyRowClass}>
                    <TableCell className="font-medium">{s.productName}</TableCell>
                    <TableCell>
                      {s.category ? (
                        <Badge variant="secondary" className="font-normal">{s.category}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-success tabular-nums font-medium">+{s.stockedIn}</TableCell>
                    <TableCell className={cn('text-right tabular-nums font-medium', s.taken > 0 ? 'text-destructive' : 'text-muted-foreground')}>
                      {s.taken > 0 ? `-${s.taken}` : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <NetChangeCell value={s.net} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile list */}
        <ul className="divide-y sm:hidden">
          {filtered.length === 0 ? (
            <li className="py-10 text-center text-sm text-muted-foreground">No products match your search.</li>
          ) : (
            visible.map((s) => (
              <li key={s.productId} className="space-y-2 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{s.productName}</p>
                  {s.category && <Badge variant="secondary" className="font-normal">{s.category}</Badge>}
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="inline-flex items-center gap-1 text-success tabular-nums font-medium">
                    <ArrowDownToLine className="size-3.5 shrink-0" />+{s.stockedIn}
                  </span>
                  <span className={cn('inline-flex items-center gap-1 tabular-nums font-medium', s.taken > 0 ? 'text-destructive' : 'text-muted-foreground')}>
                    <ArrowUpFromLine className="size-3.5 shrink-0" />{s.taken}
                  </span>
                  <span className="ml-auto"><NetChangeCell value={s.net} /></span>
                </div>
              </li>
            ))
          )}
        </ul>

        {hasMore && <ShowMore remaining={filtered.length - visibleCount} onClick={() => setVisibleCount((c) => c + PAGE_SIZE)} />}
      </DataCard>
    </div>
  )
}
