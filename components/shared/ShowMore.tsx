import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ShowMore({ remaining, onClick }: { remaining: number; onClick: () => void }) {
  return (
    <div className="flex justify-center border-t px-4 py-3">
      <Button variant="ghost" size="sm" onClick={onClick} className="text-muted-foreground">
        <ChevronDown />
        Show more ({remaining} remaining)
      </Button>
    </div>
  )
}
