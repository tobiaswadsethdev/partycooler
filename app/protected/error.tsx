'use client'

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ProtectedError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-2xl border border-dashed bg-card/50 px-6 py-20 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 ring-1 ring-inset ring-destructive/20">
        <AlertTriangle className="size-6 text-destructive" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Something went wrong</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {error.message || 'An unexpected error occurred. Please try again.'}
        </p>
        {error.digest && <p className="font-mono text-xs text-muted-foreground/70">Error ID: {error.digest}</p>}
      </div>
      <Button onClick={reset} variant="outline">
        <RefreshCw />
        Try again
      </Button>
    </div>
  )
}
