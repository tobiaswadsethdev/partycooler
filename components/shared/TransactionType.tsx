import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal } from 'lucide-react'
import type { StatusTone } from '@/components/shared/StatusPill'

export interface TransactionTypeMeta {
  label: string
  tone: StatusTone
  Icon: typeof ArrowDownToLine
  sign: '+' | '-' | ''
}

const META: Record<string, TransactionTypeMeta> = {
  ingress: { label: 'Stock in', tone: 'success', Icon: ArrowDownToLine, sign: '+' },
  stock_in: { label: 'Stock in', tone: 'success', Icon: ArrowDownToLine, sign: '+' },
  egress: { label: 'Stock out', tone: 'destructive', Icon: ArrowUpFromLine, sign: '-' },
  stock_out: { label: 'Stock out', tone: 'destructive', Icon: ArrowUpFromLine, sign: '-' },
  adjustment: { label: 'Adjustment', tone: 'warning', Icon: SlidersHorizontal, sign: '-' },
  stock_adjustment: { label: 'Adjustment', tone: 'warning', Icon: SlidersHorizontal, sign: '-' },
}

/** Display metadata for a transaction type or activity-log action. */
export function transactionTypeMeta(type: string): TransactionTypeMeta {
  return META[type] ?? { label: type.replace(/_/g, ' '), tone: 'neutral', Icon: SlidersHorizontal, sign: '' }
}

export const iconTone: Record<StatusTone, string> = {
  success: 'bg-success/10 text-success',
  destructive: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/15 text-amber-700 dark:text-warning',
  neutral: 'bg-muted text-muted-foreground',
  primary: 'bg-primary/10 text-primary',
}
