'use client'

import { useMemo, useState } from 'react'
import { PackagePlus, Package } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Empty, EmptyMedia, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent } from '@/components/ui/empty'
import { DataCard, EmptyRow, bodyRowClass, headRowClass } from '@/components/shared/DataTable'
import { SearchInput } from '@/components/shared/SearchInput'
import { StatusPill } from '@/components/shared/StatusPill'
import { RecordButton } from '@/components/record/RecordButton'
import { EditProductModal } from '@/components/products/EditProductModal'
import { DeleteProductButton } from '@/components/products/DeleteProductButton'
import { AddProductModal } from '@/components/products/AddProductModal'
import { cn } from '@/lib/utils'
import type { ProductStock, StockStatus } from '@/lib/types'

type Filter = 'all' | StockStatus

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'ok', label: 'In stock' },
  { value: 'low', label: 'Low' },
  { value: 'out', label: 'Out' },
]

const ALL_CATEGORIES = '__all__'

function StockStatusPill({ state }: { state: StockStatus }) {
  if (state === 'out') return <StatusPill tone="destructive" dot>Out of stock</StatusPill>
  if (state === 'low') return <StatusPill tone="warning" dot>Low stock</StatusPill>
  return <StatusPill tone="success" dot>In stock</StatusPill>
}

/** Fill level relative to twice the reorder threshold — a rough "how full is the fridge" gauge. */
function StockBar({ quantity, threshold, state }: { quantity: number; threshold: number; state: StockStatus }) {
  const capacity = Math.max(threshold * 2, 1)
  const pct = Math.min(100, Math.round((Math.max(quantity, 0) / capacity) * 100))
  const color = state === 'out' ? 'bg-destructive' : state === 'low' ? 'bg-warning' : 'bg-success'
  return (
    <div className="h-1.5 w-full max-w-28 overflow-hidden rounded-full bg-muted">
      <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

function ProductAvatar({ name }: { name: string }) {
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-chart-3/15 text-xs font-semibold text-primary ring-1 ring-inset ring-primary/10">
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}

function RowActions({ product }: { product: ProductStock }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <RecordButton
        productId={product.id}
        transactionType="ingress"
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground hover:text-primary"
        aria-label={`Restock ${product.name}`}
        title="Restock"
      >
        <PackagePlus />
      </RecordButton>
      <EditProductModal product={product} />
      <DeleteProductButton id={product.id} name={product.name} />
    </div>
  )
}

interface InventoryTableProps {
  products: ProductStock[]
}

export function InventoryTable({ products }: InventoryTableProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [category, setCategory] = useState(ALL_CATEGORIES)

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter((c): c is string => !!c))).sort(),
    [products]
  )

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: products.length, ok: 0, low: 0, out: 0 }
    for (const p of products) c[p.stock_status]++
    return c
  }, [products])

  if (products.length === 0) {
    return (
      <Empty className="rounded-xl border border-dashed bg-card/50 py-16">
        <EmptyMedia variant="icon"><Package /></EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>No products yet</EmptyTitle>
          <EmptyDescription>Add your first product to start tracking inventory.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <AddProductModal />
        </EmptyContent>
      </Empty>
    )
  }

  const q = search.toLowerCase()
  const filtered = products.filter(
    (p) =>
      (filter === 'all' || p.stock_status === filter) &&
      (category === ALL_CATEGORIES || p.category === category) &&
      (p.name.toLowerCase().includes(q) || (p.category ?? '').toLowerCase().includes(q))
  )

  return (
    <DataCard>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b p-3 lg:flex-row lg:items-center">
        <div role="tablist" aria-label="Filter by stock status" className="flex w-fit items-center gap-1 rounded-lg bg-muted p-1">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-all',
                filter === value ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {label}
              <span className={cn('tabular-nums', filter === value ? 'text-muted-foreground' : 'text-muted-foreground/70')}>
                {counts[value]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:justify-end">
          {categories.length > 0 && (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full bg-card shadow-xs sm:w-44" aria-label="Filter by category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <SearchInput placeholder="Search products…" aria-label="Search products" value={search} onValueChange={setSearch} />
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className={headRowClass}>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="w-48">Level</TableHead>
              <TableHead className="text-right">In stock</TableHead>
              <TableHead className="text-right">Reorder at</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <EmptyRow colSpan={7}>No products match these filters.</EmptyRow>
            ) : (
              filtered.map((product) => (
                <TableRow key={product.id} className={bodyRowClass}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <ProductAvatar name={product.name} />
                      <span className="font-medium">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {product.category ? (
                      <Badge variant="secondary" className="font-normal">{product.category}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StockBar quantity={product.quantity} threshold={product.reorder_threshold} state={product.stock_status} />
                  </TableCell>
                  <TableCell className={cn('text-right text-base font-semibold tabular-nums', product.stock_status === 'out' && 'text-destructive')}>
                    {product.quantity}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{product.reorder_threshold}</TableCell>
                  <TableCell><StockStatusPill state={product.stock_status} /></TableCell>
                  <TableCell><RowActions product={product} /></TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile list */}
      <ul className="divide-y md:hidden">
        {filtered.length === 0 ? (
          <li className="py-10 text-center text-sm text-muted-foreground">No products match these filters.</li>
        ) : (
          filtered.map((product) => (
            <li key={product.id} className="space-y-2.5 px-4 py-3">
              <div className="flex items-center gap-3">
                <ProductAvatar name={product.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {product.category ? `${product.category} · ` : ''}reorder at {product.reorder_threshold}
                  </p>
                </div>
                <span className={cn('text-lg font-semibold tabular-nums', product.stock_status === 'out' && 'text-destructive')}>{product.quantity}</span>
              </div>
              <div className="flex items-center gap-3 pl-11">
                <StockStatusPill state={product.stock_status} />
                <div className="flex-1"><StockBar quantity={product.quantity} threshold={product.reorder_threshold} state={product.stock_status} /></div>
                <RowActions product={product} />
              </div>
            </li>
          ))
        )}
      </ul>
    </DataCard>
  )
}
