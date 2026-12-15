'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { ClipboardList, Recycle } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, EmptyMedia, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { DeleteTransactionButton } from '@/components/inventory/DeleteTransactionButton'
import { DataCard, EmptyRow, bodyRowClass, headRowClass } from '@/components/shared/DataTable'
import { SearchInput } from '@/components/shared/SearchInput'
import { ShowMore } from '@/components/shared/ShowMore'
import { StatusPill } from '@/components/shared/StatusPill'
import { iconTone, transactionTypeMeta } from '@/components/shared/TransactionType'
import { attributedTo } from '@/lib/attribution'
import { cn } from '@/lib/utils'
import type { TransactionWithRelations } from '@/lib/types'

interface TransactionsTableProps {
  transactions: TransactionWithRelations[]
  /** Rows recorded by this user get a delete button. */
  currentUserId?: string
  /** Show the "By" column (off for the user's own list). */
  showAttribution?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const PAGE_SIZE = 20

/** "Pant" restocks also say who recorded them, since they aren't attributed to that person. */
function Attribution({ t }: { t: TransactionWithRelations }) {
  return (
    <div>
      <div>{attributedTo(t)}</div>
      {t.paid_by_pant && t.recorder && (
        <div className="text-xs text-muted-foreground">recorded by {t.recorder.name ?? t.recorder.email}</div>
      )}
    </div>
  )
}

function PantPill() {
  return (
    <StatusPill tone="primary" icon={<Recycle className="size-3" />}>
      Pant
    </StatusPill>
  )
}

export function TransactionsTable({
  transactions,
  currentUserId,
  showAttribution = true,
  emptyTitle = 'No transactions yet',
  emptyDescription = 'Transactions will appear here once recorded.',
}: TransactionsTableProps) {
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const q = search.toLowerCase()
  const filtered = transactions.filter((t) =>
    [t.product?.name, transactionTypeMeta(t.transaction_type).label, t.notes, attributedTo(t)]
      .some((field) => (field ?? '').toLowerCase().includes(q))
  )

  if (transactions.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card/50">
        <EmptyMedia variant="icon"><ClipboardList /></EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const visible = filtered.slice(0, visibleCount)
  const hasMore = filtered.length > visibleCount
  const canDelete = (t: TransactionWithRelations) => !!currentUserId && t.user_id === currentUserId
  const colSpan = 5 + (showAttribution ? 1 : 0)

  return (
    <div className="space-y-3">
      <SearchInput
        placeholder="Search transactions…"
        aria-label="Search transactions"
        value={search}
        onValueChange={(v) => { setSearch(v); setVisibleCount(PAGE_SIZE) }}
      />

      <DataCard>
        {/* Desktop table */}
        <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow className={headRowClass}>
                <TableHead>Type</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                {showAttribution && <TableHead>By</TableHead>}
                <TableHead className="text-right">Date</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <EmptyRow colSpan={colSpan}>No transactions match your search.</EmptyRow>
              ) : (
                visible.map((t) => {
                  const meta = transactionTypeMeta(t.transaction_type)
                  return (
                    <TableRow key={t.id} className={bodyRowClass}>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <StatusPill tone={meta.tone} icon={<meta.Icon className="size-3" />}>{meta.label}</StatusPill>
                          {t.paid_by_pant && <PantPill />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{t.product?.name ?? '—'}</div>
                        {t.notes && <div className="max-w-56 truncate text-xs text-muted-foreground">{t.notes}</div>}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{meta.sign}{t.quantity}</TableCell>
                      {showAttribution && (
                        <TableCell className="text-muted-foreground"><Attribution t={t} /></TableCell>
                      )}
                      <TableCell className="text-right text-muted-foreground tabular-nums">
                        {format(new Date(t.transaction_date), 'MMM d, HH:mm')}
                      </TableCell>
                      <TableCell>
                        {canDelete(t) && <DeleteTransactionButton id={t.id} productName={t.product?.name} />}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile list */}
        <ul className="divide-y sm:hidden">
          {filtered.length === 0 ? (
            <li className="py-10 text-center text-sm text-muted-foreground">No transactions match your search.</li>
          ) : (
            visible.map((t) => {
              const meta = transactionTypeMeta(t.transaction_type)
              return (
                <li key={t.id} className="flex items-start gap-3 px-4 py-3">
                  <div className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', iconTone[meta.tone])}>
                    <meta.Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{t.product?.name ?? '—'}</span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{meta.sign}{t.quantity}</span>
                    </div>
                    {t.notes && <p className="truncate text-sm text-muted-foreground">{t.notes}</p>}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {meta.label}
                      {t.paid_by_pant && ' · paid by pant'}
                      {' · '}{format(new Date(t.transaction_date), 'MMM d, HH:mm')}
                      {showAttribution && !t.paid_by_pant && <> · {attributedTo(t)}</>}
                    </p>
                  </div>
                  {canDelete(t) && <DeleteTransactionButton id={t.id} productName={t.product?.name} />}
                </li>
              )
            })
          )}
        </ul>

        {hasMore && <ShowMore remaining={filtered.length - visibleCount} onClick={() => setVisibleCount((c) => c + PAGE_SIZE)} />}
      </DataCard>
    </div>
  )
}
