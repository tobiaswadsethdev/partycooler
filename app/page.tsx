import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Moon,
  Recycle,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/Logo'
import { ProductPreview } from '@/components/marketing/ProductPreview'

const FEATURES = [
  { icon: Smartphone, title: 'Two-tap logging', body: 'Record stock in or out from any device. The quick-entry panel is always one click away.' },
  { icon: Bell, title: 'Low-stock signals', body: 'Set a reorder threshold per product and see at a glance what needs restocking.' },
  { icon: BarChart3, title: 'Live dashboards', body: 'Trend charts, stock levels and KPIs that update the moment someone grabs a drink.' },
  { icon: Users, title: 'Team insights', body: 'A per-person, per-product matrix shows exactly who drinks what — no spreadsheets.' },
  { icon: Recycle, title: 'Pant tracking', body: 'Restocks paid with bottle-deposit money are tracked separately from personal spend.' },
  { icon: Bot, title: 'MCP server', body: 'Let Claude or any MCP client log drinks for you over OAuth — scoped to your account.' },
]

const STEPS = [
  { n: '01', title: 'Add your products', body: 'Build your catalog with categories and reorder thresholds.' },
  { n: '02', title: 'Log as you go', body: 'Everyone records stock in and out — from the web, mobile or an AI agent.' },
  { n: '03', title: 'Stay stocked', body: 'Dashboards and alerts tell you what to buy before the fridge runs dry.' },
]

export default async function RootPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/protected/home')
  }

  return (
    <div className="min-h-svh bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:border-border/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link href="/"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#mcp" className="transition-colors hover:text-foreground">MCP</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button size="sm" className="shadow-sm" asChild>
              <Link href="/auth/sign-up">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 opacity-50" />
          <div className="bg-glow pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 text-center sm:pt-28">
            <a
              href="#mcp"
              className="mx-auto inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium shadow-xs backdrop-blur transition-colors hover:bg-accent"
            >
              <Sparkles className="size-3.5 text-primary" />
              New: log drinks from Claude with our MCP server
              <ArrowRight className="size-3 text-muted-foreground" />
            </a>
            <h1 className="text-gradient mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tighter text-balance sm:text-6xl">
              Inventory for the office fridge, <span className="text-brand-gradient">done right.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground text-pretty sm:text-lg">
              Partycooler is the real-time stock tracker for drinks. Log what goes in and out, know who drank what,
              and never run out of the good stuff again.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="h-11 px-6 shadow-md shadow-primary/25" asChild>
                <Link href="/auth/sign-up">
                  Start for free
                  <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-11 px-6" asChild>
                <Link href="/auth/login">Sign in to your workspace</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No credit card. No spreadsheets. Just cold drinks.</p>

            <div className="relative mx-auto mt-16 max-w-3xl">
              <div className="absolute -inset-x-10 -top-10 -bottom-10 rounded-[2rem] bg-primary/10 blur-3xl" />
              <ProductPreview className="relative text-left" />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-t bg-muted/30">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold text-primary">Everything you need</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Built for teams who take their refreshments seriously
              </h2>
            </div>
            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <div key={title} className="bg-card p-7 transition-colors hover:bg-accent/40">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="mt-5 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-t">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-primary">How it works</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Up and running in minutes</h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ n, title, body }) => (
                <div key={n} className="relative rounded-2xl border bg-card p-6 shadow-xs">
                  <span className="font-mono text-xs font-medium text-primary">{n}</span>
                  <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* MCP */}
        <section id="mcp" className="scroll-mt-20 border-t bg-muted/30">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-primary">For the AI-native office</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                “Hey Claude, I just had a Pepsi Max.”
              </h2>
              <p className="mt-4 text-muted-foreground text-pretty">
                Partycooler ships a hosted MCP server. Connect it once with OAuth and your assistant can list what&apos;s in
                stock and log consumption on your behalf — always attributed to you, never anyone else.
              </p>
              <ul className="mt-6 space-y-2 text-sm">
                {['OAuth 2.1 via Supabase Auth', 'Row-level security on every call', 'consume_drink and list_drinks tools'].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Activity className="size-4 text-primary" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border bg-zinc-950 text-zinc-100 shadow-2xl shadow-primary/10">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
                <span className="size-2.5 rounded-full bg-white/20" />
                <span className="size-2.5 rounded-full bg-white/20" />
                <span className="size-2.5 rounded-full bg-white/20" />
                <span className="ml-3 font-mono text-[11px] text-zinc-400">mcp.json</span>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
{`{
  "mcpServers": {
    "partycooler": {
      "url": "https://<your-app>/api/mcp/mcp"
    }
  }
}`}
              </pre>
              <div className="border-t border-white/10 px-5 py-4 font-mono text-[12px] text-zinc-400">
                <span className="text-emerald-400">✓</span> Recorded 1 x Pepsi Max consumed by you. 23 left in stock.
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <div className="relative overflow-hidden rounded-3xl bg-primary px-8 py-16 text-center text-primary-foreground shadow-xl shadow-primary/20">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(255,255,255,0.25),transparent)]" />
              <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Ready to keep things cool?
              </h2>
              <p className="relative mx-auto mt-3 max-w-md text-primary-foreground/80">
                Create a workspace in seconds and invite your team.
              </p>
              <Button size="lg" variant="secondary" className="relative mt-8 h-11 px-6 shadow-md" asChild>
                <Link href="/auth/sign-up">
                  Get started — it&apos;s free
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p className="flex items-center gap-1.5">
            <Moon className="size-3.5" /> © {new Date().getFullYear()} Partycooler. Keep it cold.
          </p>
        </div>
      </footer>
    </div>
  )
}
