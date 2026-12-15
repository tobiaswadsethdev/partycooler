'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { Product } from '@/lib/types'
import type { ProductFormValues } from '@/lib/actions/products'

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.string().optional(),
  reorder_threshold: z.coerce.number().int().min(0).default(5),
})

type ProductFormInput = z.input<typeof productSchema>

interface ProductFormProps {
  defaultValues?: Partial<Pick<Product, 'name' | 'category' | 'reorder_threshold'>>
  onSubmit: (values: ProductFormValues) => Promise<void>
  submitLabel: string
  onCancel: () => void
}

export function ProductForm({ defaultValues, onSubmit, submitLabel, onCancel }: ProductFormProps) {
  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: defaultValues?.name ?? '',
      category: defaultValues?.category ?? '',
      reorder_threshold: defaultValues?.reorder_threshold ?? 5,
    },
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Coca-Cola 330ml" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Soft drinks" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="reorder_threshold"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reorder threshold</FormLabel>
                <FormControl>
                  <Input type="number" min="0" placeholder="5" {...field} value={field.value as number | string} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="-mx-6 -mb-6 mt-2 flex justify-end gap-2 rounded-b-lg border-t bg-muted/40 px-6 py-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Saving...' : submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  )
}
