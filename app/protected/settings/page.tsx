import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Bot } from 'lucide-react'
import { getCurrentProfile } from '@/lib/data/session'
import { ProfileForm } from '@/components/settings/ProfileForm'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'
import { CopyField } from '@/components/settings/CopyField'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusPill } from '@/components/shared/StatusPill'

export const metadata: Metadata = { title: 'Settings' }

function SettingsRow({
  id,
  title,
  description,
  children,
}: {
  id?: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="grid scroll-mt-20 gap-6 py-8 first:pt-0 md:grid-cols-[260px_minmax(0,1fr)] md:gap-10">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="max-w-xl rounded-xl border bg-card p-6 shadow-xs">{children}</div>
    </section>
  )
}

export default async function SettingsPage() {
  const [profile, h] = await Promise.all([getCurrentProfile(), headers()])
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  const mcpUrl = `${proto}://${host}/api/mcp/mcp`

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Account" title="Settings" description="Manage your profile, security and connected apps." />

      <div className="divide-y">
        <SettingsRow title="Profile" description="This is how you appear to your teammates in activity logs.">
          <ProfileForm defaultName={profile?.name ?? ''} email={profile?.email ?? ''} />
        </SettingsRow>
        <SettingsRow title="Password" description="Use at least 6 characters. You will stay signed in on this device.">
          <ChangePasswordForm />
        </SettingsRow>
        <SettingsRow
          id="integrations"
          title="Integrations"
          description="Connect Claude or any MCP client to log drinks on your behalf."
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
                <Bot className="size-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">MCP server</p>
                  <StatusPill tone="success" dot>Available</StatusPill>
                </div>
                <p className="text-sm text-muted-foreground">
                  Add this URL as a connector in your MCP client. You&apos;ll be asked to sign in and approve access;
                  every drink is recorded as you.
                </p>
              </div>
            </div>
            <CopyField value={mcpUrl} label="MCP server URL" />
            <p className="text-xs text-muted-foreground">
              Tools: <code className="font-mono">consume_drink</code>, <code className="font-mono">list_drinks</code>
            </p>
          </div>
        </SettingsRow>
      </div>
    </div>
  )
}
