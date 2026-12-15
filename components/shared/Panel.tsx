import { cn } from '@/lib/utils'

interface PanelProps {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}

/** Card with a bordered header row — used for dashboard widgets. */
export function Panel({ title, description, action, children, className, contentClassName }: PanelProps) {
  return (
    <section className={cn('flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs', className)}>
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className={cn('flex-1', contentClassName)}>{children}</div>
    </section>
  )
}
