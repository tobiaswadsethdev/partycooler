'use client'

import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchInputProps extends Omit<React.ComponentProps<typeof Input>, 'onChange'> {
  onValueChange: (value: string) => void
}

export function SearchInput({ onValueChange, className, ...props }: SearchInputProps) {
  return (
    <div className={cn('relative w-full sm:max-w-xs', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input {...props} onChange={(e) => onValueChange(e.target.value)} className="h-9 bg-card pl-9 shadow-xs" />
    </div>
  )
}
