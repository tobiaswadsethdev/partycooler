import { Activity, Boxes, LayoutGrid, Settings, type LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

export const mainNav: NavItem[] = [
  { href: '/protected/home', label: 'Overview', description: 'KPIs, trends and what needs restocking', icon: LayoutGrid },
  { href: '/protected/inventory', label: 'Inventory', description: 'Stock levels and product catalog', icon: Boxes },
  { href: '/protected/activity', label: 'Activity', description: 'Transaction log, your history and team usage', icon: Activity },
]

export const settingsNav: NavItem = {
  href: '/protected/settings',
  label: 'Settings',
  description: 'Profile and password',
  icon: Settings,
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/')
}

export function findNavItem(pathname: string) {
  return [...mainNav, settingsNav].find((item) => isActivePath(pathname, item.href))
}
