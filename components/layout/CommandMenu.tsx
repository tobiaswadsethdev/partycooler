'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { ArrowDownToLine, ArrowUpFromLine, Monitor, Moon, Plus, Search, Sun } from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { Kbd } from '@/components/ui/kbd'
import { mainNav, settingsNav } from '@/components/layout/nav'
import { useRecordTransaction } from '@/components/record/RecordTransactionProvider'

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const router = useRouter()
  const { setTheme } = useTheme()
  const { openRecord, products } = useRecordTransaction()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function run(action: () => void) {
    setOpen(false)
    setQuery('')
    action()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-8 w-64 items-center gap-2 rounded-lg border bg-background/60 px-2.5 text-sm text-muted-foreground shadow-xs transition-colors hover:bg-accent hover:text-foreground md:flex"
      >
        <Search className="size-3.5" />
        <span>Search or jump to…</span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command menu"
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
      >
        <Search className="size-4" />
      </button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Command menu" description="Navigate or run a command">
        <CommandInput placeholder="Type a command or search…" value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => run(() => openRecord())}>
              <Plus />
              <span>Record transaction</span>
            </CommandItem>
          </CommandGroup>
          {products.length > 0 && (
            <CommandGroup heading="Quick log">
              {products.map((p) => {
                return (
                  <CommandItem
                    key={p.id}
                    value={`Take a ${p.name}`}
                    keywords={['log', 'drink', p.category ?? '']}
                    disabled={p.quantity <= 0}
                    onSelect={() => run(() => openRecord({ productId: p.id, type: 'egress' }))}
                  >
                    <ArrowUpFromLine />
                    <span>Take a {p.name}</span>
                    <span className="ml-auto text-xs tabular-nums text-muted-foreground">{p.quantity} left</span>
                  </CommandItem>
                )
              })}
              {/* Restock entries only appear once the user starts typing, to keep the default list short. */}
              {query.trim() !== '' && products.map((p) => (
                <CommandItem
                  key={`restock-${p.id}`}
                  value={`Restock ${p.name}`}
                  keywords={['stock in', p.category ?? '']}
                  onSelect={() => run(() => openRecord({ productId: p.id, type: 'ingress' }))}
                >
                  <ArrowDownToLine />
                  <span>Restock {p.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandSeparator />
          <CommandGroup heading="Navigate">
            {[...mainNav, settingsNav].map(({ href, label, description, icon: Icon }) => (
              <CommandItem key={href} value={`${label} ${description}`} onSelect={() => run(() => router.push(href))}>
                <Icon />
                <span>{label}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">{description}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Theme">
            <CommandItem onSelect={() => run(() => setTheme('light'))}><Sun /> Light</CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('dark'))}><Moon /> Dark</CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('system'))}><Monitor /> System</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
