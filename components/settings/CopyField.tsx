'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex items-center gap-2">
      <code className="flex h-9 min-w-0 flex-1 items-center truncate rounded-md border bg-muted/50 px-3 font-mono text-xs">
        {value}
      </code>
      <Button type="button" variant="outline" size="icon" onClick={copy} aria-label={`Copy ${label}`}>
        {copied ? <Check className="text-success" /> : <Copy />}
      </Button>
    </div>
  )
}
