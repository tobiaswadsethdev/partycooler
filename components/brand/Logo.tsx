import { Snowflake } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm ring-1 ring-inset ring-white/15',
        className
      )}
    >
      <Snowflake className="size-4" strokeWidth={2.25} />
    </div>
  )
}

export function Logo({ className, showBadge = false }: { className?: string; showBadge?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">Partycooler</span>
      {showBadge && (
        <span className="rounded-full border px-1.5 py-px text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Beta
        </span>
      )}
    </span>
  )
}
