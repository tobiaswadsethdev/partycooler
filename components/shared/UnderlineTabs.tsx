import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

/** Page-level tabs with an underline indicator (vs. the pill-style default). */
export function UnderlineTabsList({ className, ...props }: React.ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      className={cn(
        'h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b bg-transparent p-0',
        className
      )}
      {...props}
    />
  )
}

export function UnderlineTabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        '-mb-px h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-0.5 pb-3 pt-1 text-muted-foreground shadow-none',
        'hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none',
        'dark:text-muted-foreground dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent',
        className
      )}
      {...props}
    />
  )
}

export function TabCount({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium tabular-nums text-muted-foreground">
      {children}
    </span>
  )
}

export { Tabs, TabsContent }
