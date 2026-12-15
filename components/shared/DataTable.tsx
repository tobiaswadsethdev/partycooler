import { cn } from '@/lib/utils'

/** Card-style wrapper for tables and mobile list stacks. */
export function DataCard({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('overflow-hidden rounded-xl border bg-card shadow-xs', className)} {...props} />
}

/** Apply to the header `<TableRow>` for the muted, uppercase column-label style. */
export const headRowClass =
  'bg-muted/40 hover:bg-muted/40 [&>th]:h-10 [&>th]:text-[11px] [&>th]:font-medium [&>th]:uppercase [&>th]:tracking-wider [&>th]:text-muted-foreground [&>th:first-child]:pl-4 [&>th:last-child]:pr-4'

/** Apply to body `<TableRow>`s for consistent padding. */
export const bodyRowClass = '[&>td]:py-3 [&>td:first-child]:pl-4 [&>td:last-child]:pr-4'

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-10 text-center text-sm text-muted-foreground">
        {children}
      </td>
    </tr>
  )
}
