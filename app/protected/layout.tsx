import { redirect } from 'next/navigation'
import { getCurrentProfile, getCurrentUser } from '@/lib/data/session'
import { getProductStock } from '@/lib/data/products'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { Header } from '@/components/layout/Header'
import { MobileNav } from '@/components/layout/MobileNav'
import { RecordTransactionProvider } from '@/components/record/RecordTransactionProvider'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Stock feeds the global "Record transaction" dialog and the sidebar's
  // low-stock badge. Both are request-cached, so pages reuse them for free.
  const [profile, products] = await Promise.all([getCurrentProfile(), getProductStock()])
  const lowStockCount = products.filter((p) => p.stock_status !== 'ok').length

  return (
    <RecordTransactionProvider products={products}>
      <SidebarProvider>
        <AppSidebar
          name={profile?.name ?? null}
          email={profile?.email ?? user.email ?? ''}
          lowStockCount={lowStockCount}
        />
        <SidebarInset>
          <Header />
          <main className="flex-1 px-4 py-6 pb-28 sm:px-6 md:pb-10 lg:px-8">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
          <MobileNav />
        </SidebarInset>
      </SidebarProvider>
    </RecordTransactionProvider>
  )
}
