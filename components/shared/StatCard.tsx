import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Tone = 'default' | 'success' | 'destructive' | 'warning'

const toneStyles: Record<Tone, { icon: string; value: string }> = {
  default: { icon: 'bg-primary/10 text-primary ring-primary/15', value: '' },
  success: { icon: 'bg-success/10 text-success ring-success/20', value: '' },
  destructive: { icon: 'bg-destructive/10 text-destructive ring-destructive/20', value: 'text-destructive' },
  warning: { icon: 'bg-warning/15 text-warning ring-warning/25', value: '' },
}

interface StatCardProps {
  label: string
  value: React.ReactNode
  icon: LucideIcon
  hint?: React.ReactNode
  tone?: Tone
  children?: React.ReactNode
  className?: string
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'default', children, className }: StatCardProps) {
  const styles = toneStyles[tone]
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className={cn('flex size-8 items-center justify-center rounded-lg ring-1 ring-inset', styles.icon)}>
          <Icon className="size-4" />
        </div>
      </div>
      <div className={cn('mt-3 text-3xl font-semibold tracking-tight tabular-nums', styles.value)}>{value}</div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  )
}
