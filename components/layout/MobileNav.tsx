'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { mainNav, settingsNav, isActivePath, type NavItem } from '@/components/layout/nav'
import { useRecordTransaction } from '@/components/record/RecordTransactionProvider'

function Tab({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = isActivePath(pathname, item.href)
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors',
        isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <Icon className="size-5" />
      <span>{item.label}</span>
    </Link>
  )
}

export function MobileNav() {
  const pathname = usePathname()
  const { openRecord } = useRecordTransaction()
  const [overview, inventory, activity] = mainNav

  return (
    <nav className="fixed inset-x-3 bottom-3 z-50 flex h-16 items-center rounded-2xl border bg-background/85 px-1 shadow-lg shadow-black/5 backdrop-blur-xl md:hidden">
      <Tab item={overview} pathname={pathname} />
      <Tab item={inventory} pathname={pathname} />
      <div className="flex flex-1 items-center justify-center">
        <button
          type="button"
          onClick={() => openRecord()}
          aria-label="Record transaction"
          className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/30 transition-transform active:scale-95"
        >
          <Plus className="size-5" />
        </button>
      </div>
      <Tab item={activity} pathname={pathname} />
      <Tab item={settingsNav} pathname={pathname} />
    </nav>
  )
}
