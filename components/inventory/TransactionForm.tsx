'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowDownToLine, ArrowUpFromLine, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { createTransaction } from '@/lib/actions/transactions'
import type { ProductStock } from '@/lib/types'

const schema = z.object({
  product_id: z.string().uuid('Please select a product'),
  transaction_type: z.enum(['ingress', 'egress']),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  paid_by_pant: z.boolean().default(false),
  is_adjustment: z.boolean().default(false),
})

type FormInput = z.input<typeof schema>
type FormValues = z.output<typeof schema>

interface TransactionFormProps {
  products: ProductStock[]
  defaultProductId?: string
  defaultType?: 'ingress' | 'egress'
  onSuccess?: () => void
}

const TYPES = [
  { value: 'egress', label: 'Stock out', Icon: ArrowUpFromLine, active: 'bg-card text-destructive shadow-sm ring-1 ring-border' },
  { value: 'ingress', label: 'Stock in', Icon: ArrowDownToLine, active: 'bg-card text-success shadow-sm ring-1 ring-border' },
] as const

export function TransactionForm({
  products,
  defaultProductId,
  defaultType = 'egress',
  onSuccess,
}: TransactionFormProps) {
  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      product_id: defaultProductId ?? '',
      transaction_type: defaultType,
      quantity: 1,
      paid_by_pant: false,
      is_adjustment: false,
    },
  })

  const transactionType = form.watch('transaction_type')
  const isAdjustment = form.watch('is_adjustment')

  async function onSubmit(values: FormValues) {
    const transactionTypeToSubmit =
      values.transaction_type === 'egress' && values.is_adjustment ? 'adjustment' : values.transaction_type

    const result = await createTransaction({
      product_id: values.product_id,
      transaction_type: transactionTypeToSubmit,
      quantity: values.quantity,
      paid_by_pant: values.paid_by_pant,
    })

    if (result.success) {
      toast.success(
        transactionTypeToSubmit === 'ingress'
          ? 'Stock added successfully'
          : transactionTypeToSubmit === 'adjustment'
          ? 'Stock adjustment recorded'
          : 'Stock removed successfully'
      )
      form.reset({
        product_id: values.product_id,
        transaction_type: values.transaction_type,
        quantity: 1,
        paid_by_pant: false,
        is_adjustment: false,
      })
      onSuccess?.()
    } else {
      toast.error(result.error)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        {/* Transaction type segmented control */}
        <FormField
          control={form.control}
          name="transaction_type"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div role="radiogroup" aria-label="Transaction type" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                  {TYPES.map(({ value, label, Icon, active }) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === value}
                      onClick={() => {
                        field.onChange(value)
                        if (value === 'ingress') form.setValue('is_adjustment', false)
                        else form.setValue('paid_by_pant', false)
                      }}
                      className={cn(
                        'flex h-9 items-center justify-center gap-2 rounded-md text-sm font-medium transition-all',
                        field.value === value ? active : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className="size-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="product_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {products.map((p) => {
                    const isOutOfStock = transactionType === 'egress' && p.quantity <= 0
                    return (
                      <SelectItem key={p.id} value={p.id} disabled={isOutOfStock}>
                        <span>{p.name}</span>
                        {p.category && <span className="text-muted-foreground">· {p.category}</span>}
                        <span className="ml-auto pl-3 text-xs tabular-nums text-muted-foreground">{p.quantity} left</span>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => {
            const current = Number(field.value) || 0
            return (
              <FormItem>
                <FormLabel>Quantity</FormLabel>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Decrease quantity"
                    onClick={() => field.onChange(Math.max(1, current - 1))}
                  >
                    <Minus />
                  </Button>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      inputMode="numeric"
                      className="text-center text-base font-semibold tabular-nums"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value as number | string}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Increase quantity"
                    onClick={() => field.onChange(current + 1)}
                  >
                    <Plus />
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )
          }}
        />

        {transactionType === 'ingress' && (
          <FormField
            control={form.control}
            name="paid_by_pant"
            render={({ field }) => (
              <FormItem className="flex items-start gap-3 rounded-lg border p-3">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                </FormControl>
                <div className="space-y-0.5">
                  <FormLabel className="cursor-pointer">Paid by pant</FormLabel>
                  <FormDescription className="text-xs">Bought with bottle-deposit money, not attributed to you.</FormDescription>
                </div>
              </FormItem>
            )}
          />
        )}

        {transactionType === 'egress' && (
          <FormField
            control={form.control}
            name="is_adjustment"
            render={({ field }) => (
              <FormItem className="flex items-start gap-3 rounded-lg border p-3">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                </FormControl>
                <div className="space-y-0.5">
                  <FormLabel className="cursor-pointer">Stock adjustment</FormLabel>
                  <FormDescription className="text-xs">Correct a count difference instead of logging consumption.</FormDescription>
                </div>
              </FormItem>
            )}
          />
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full shadow-sm"
          disabled={form.formState.isSubmitting}
          variant={transactionType === 'egress' && !isAdjustment ? 'destructive' : 'default'}
        >
          {form.formState.isSubmitting
            ? 'Recording…'
            : transactionType === 'ingress'
            ? 'Record stock in'
            : isAdjustment
            ? 'Record adjustment'
            : 'Record stock out'}
        </Button>
      </form>
    </Form>
  )
}
