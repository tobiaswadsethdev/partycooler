import { cn } from '@/lib/utils'

export type StatusTone = 'success' | 'destructive' | 'warning' | 'neutral' | 'primary'

const tones: Record<StatusTone, string> = {
  success: 'bg-success/10 text-success ring-success/20',
  destructive: 'bg-destructive/10 text-destructive ring-destructive/20',
  warning: 'bg-warning/15 text-amber-700 ring-warning/30 dark:text-warning',
  neutral: 'bg-muted text-muted-foreground ring-border',
  primary: 'bg-primary/10 text-primary ring-primary/20',
}

const dots: Record<StatusTone, string> = {
  success: 'bg-success',
  destructive: 'bg-destructive',
  warning: 'bg-warning',
  neutral: 'bg-muted-foreground/60',
  primary: 'bg-primary',
}

interface StatusPillProps {
  tone: StatusTone
  children: React.ReactNode
  icon?: React.ReactNode
  dot?: boolean
  className?: string
}

/** Small rounded status label. Pass `icon` for transaction types, `dot` for stock states. */
export function StatusPill({ tone, children, icon, dot, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {dot && <span className={cn('size-1.5 rounded-full', dots[tone])} />}
      {icon}
      {children}
    </span>
  )
}
