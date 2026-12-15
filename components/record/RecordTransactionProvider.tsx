'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { TransactionForm } from '@/components/inventory/TransactionForm'
import type { ProductStock } from '@/lib/types'

interface RecordOptions {
  productId?: string
  type?: 'ingress' | 'egress'
}

interface RecordContextValue {
  openRecord: (options?: RecordOptions) => void
  products: ProductStock[]
}

const RecordContext = createContext<RecordContextValue | null>(null)

export function useRecordTransaction() {
  const ctx = useContext(RecordContext)
  if (!ctx) throw new Error('useRecordTransaction must be used inside <RecordTransactionProvider>')
  return ctx
}

interface RecordTransactionProviderProps {
  products: ProductStock[]
  children: React.ReactNode
}

/**
 * App-wide "Record transaction" dialog. Any client component under the
 * protected layout can open it (optionally pre-filled) via `useRecordTransaction()`.
 */
export function RecordTransactionProvider({ products, children }: RecordTransactionProviderProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<RecordOptions>({})
  // Bumped on every open so the form remounts with fresh defaults.
  const [formKey, setFormKey] = useState(0)

  const openRecord = useCallback((opts: RecordOptions = {}) => {
    setOptions(opts)
    setFormKey((k) => k + 1)
    setOpen(true)
  }, [])

  const value = useMemo(() => ({ openRecord, products }), [openRecord, products])

  return (
    <RecordContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
          <DialogHeader className="relative border-b px-6 pt-6 pb-5 text-left">
            <div className="bg-glow pointer-events-none absolute inset-0" />
            <div className="relative flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
                <Zap className="size-4" />
              </div>
              <div className="space-y-0.5">
                <DialogTitle>Record transaction</DialogTitle>
                <DialogDescription>Stock levels update instantly for the whole team.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="p-6">
            {products.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add products in Inventory before recording transactions.</p>
            ) : (
              <TransactionForm
                key={formKey}
                products={products}
                defaultProductId={options.productId}
                defaultType={options.type}
                onSuccess={() => {
                  setOpen(false)
                  router.refresh()
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </RecordContext.Provider>
  )
}
