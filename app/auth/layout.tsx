import Link from 'next/link'
import { Check } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { ProductPreview } from '@/components/marketing/ProductPreview'

const POINTS = [
  'Log a drink in two taps — on desktop or phone',
  'Real-time stock levels and low-stock alerts',
  'Per-person usage and pant tracking built in',
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Form column */}
      <div className="relative flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" className="w-fit">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Partycooler. Keep it cold.
        </p>
      </div>

      {/* Brand panel */}
      <div className="relative hidden overflow-hidden border-l bg-muted/40 lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20">
        <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 opacity-60" />
        <div className="bg-glow pointer-events-none absolute inset-0" />
        <div className="relative space-y-10">
          <div className="space-y-4">
            <h2 className="text-gradient max-w-md text-3xl font-semibold tracking-tight text-balance xl:text-4xl">
              The inventory system your office fridge deserves.
            </h2>
            <ul className="space-y-2.5">
              {POINTS.map((point) => (
                <li key={point} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <ProductPreview className="max-w-lg" />
        </div>
      </div>
    </div>
  )
}
