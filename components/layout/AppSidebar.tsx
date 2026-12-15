'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bot, Sparkles } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { Logo } from '@/components/brand/Logo'
import { UserMenu } from '@/components/layout/UserMenu'
import { mainNav, settingsNav, isActivePath, type NavItem } from '@/components/layout/nav'

interface AppSidebarProps {
  name: string | null
  email: string
  lowStockCount: number
}

function NavLink({ item, pathname, badge }: { item: NavItem; pathname: string; badge?: number }) {
  const isActive = isActivePath(pathname, item.href)
  const Icon = item.icon
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={item.label}
        className="h-9 text-sidebar-foreground/80 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground data-[active=true]:shadow-xs data-[active=true]:ring-1 data-[active=true]:ring-sidebar-border"
      >
        <Link href={item.href} aria-current={isActive ? 'page' : undefined}>
          <Icon className={isActive ? 'text-primary' : undefined} />
          <span>{item.label}</span>
        </Link>
      </SidebarMenuButton>
      {badge ? (
        <SidebarMenuBadge className="top-2! rounded-full bg-destructive/10 text-destructive ring-1 ring-inset ring-destructive/20">
          {badge}
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  )
}

export function AppSidebar({ name, email, lowStockCount }: AppSidebarProps) {
  const pathname = usePathname()

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="px-3 pt-3 pb-2">
        <Link href="/protected/home" className="rounded-md px-1 py-1">
          <Logo showBadge />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {mainNav.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  badge={item.href === '/protected/inventory' ? lowStockCount : undefined}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              <NavLink item={settingsNav} pathname={pathname} />
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-3">
        <Link
          href="/protected/settings#integrations"
          className="group-data-[collapsible=icon]:hidden relative block overflow-hidden rounded-xl border bg-card p-3.5 shadow-xs transition-shadow hover:shadow-md"
        >
          <div className="bg-glow pointer-events-none absolute inset-0" />
          <div className="relative space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="size-3.5 text-primary" />
              New: MCP server
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Log drinks straight from Claude or any other MCP client.
            </p>
            <div className="flex items-center gap-1 pt-0.5 text-[11px] font-medium text-primary">
              <Bot className="size-3" /> Connect in Settings →
            </div>
          </div>
        </Link>
        <UserMenu name={name} email={email} />
      </SidebarFooter>
    </Sidebar>
  )
}
