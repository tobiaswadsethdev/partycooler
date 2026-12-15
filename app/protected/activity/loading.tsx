import { Skeleton } from '@/components/ui/skeleton'

export default function ActivityLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-card p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-28" />
            <div className="flex gap-3 border-t pt-3">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-10" />
              <Skeleton className="ml-auto h-5 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card shadow-xs">
        <div className="space-y-2 border-b p-6 pb-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="p-6"><Skeleton className="h-[220px] w-full" /></div>
      </div>

      <div className="space-y-5">
        <div className="flex gap-6 border-b pb-3">
          {[110, 140, 100, 70].map((w, i) => (
            <Skeleton key={i} className="h-5" style={{ width: w }} />
          ))}
        </div>
        <Skeleton className="h-9 w-72" />
        <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 py-3.5 last:border-0">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="ml-auto h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
