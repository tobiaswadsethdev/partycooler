import type { Metadata } from 'next'
import { AlertTriangle, Boxes, Package, PackageX } from 'lucide-react'
import { getProductStock } from '@/lib/data/products'
import { AddProductModal } from '@/components/products/AddProductModal'
import { InventoryTable } from '@/components/inventory/InventoryTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatCard } from '@/components/shared/StatCard'

export const metadata: Metadata = { title: 'Inventory' }

export default async function InventoryPage() {
  const products = await getProductStock()

  const units = products.reduce((sum, p) => sum + Math.max(0, p.quantity), 0)
  const out = products.filter((p) => p.stock_status === 'out').length
  const low = products.filter((p) => p.stock_status === 'low').length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory"
        title="Stock & catalog"
        description="Live stock levels for every product. Restock, edit or remove products inline."
        actions={products.length > 0 && <AddProductModal />}
      />

      {products.length > 0 && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard label="Products" value={products.length} icon={Package} hint="in your catalog" />
          <StatCard label="Units in stock" value={units} icon={Boxes} hint="across all products" tone="success" />
          <StatCard label="Low stock" value={low} icon={AlertTriangle} hint="at or below reorder level" tone={low ? 'warning' : 'default'} />
          <StatCard label="Out of stock" value={out} icon={PackageX} hint="need restocking now" tone={out ? 'destructive' : 'default'} />
        </div>
      )}

      <InventoryTable products={products} />
    </div>
  )
}
