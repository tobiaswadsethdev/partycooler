'use client'

import { usePathname } from 'next/navigation'
import { Plus } from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { CommandMenu } from '@/components/layout/CommandMenu'
import { findNavItem } from '@/components/layout/nav'
import { useRecordTransaction } from '@/components/record/RecordTransactionProvider'

export function Header() {
  const pathname = usePathname()
  const current = findNavItem(pathname)
  const { openRecord } = useRecordTransaction()

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur-md md:rounded-t-xl">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden sm:inline-flex">Partycooler</BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:inline-flex" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium">{current?.label ?? 'Overview'}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex items-center gap-1.5">
        <CommandMenu />
        <ThemeToggle />
        <Button size="sm" className="hidden shadow-sm sm:inline-flex" onClick={() => openRecord()}>
          <Plus />
          Record
        </Button>
      </div>
    </header>
  )
}
