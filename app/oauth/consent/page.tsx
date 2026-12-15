'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ArrowLeftRight, Bot, ShieldCheck } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { LogoMark } from '@/components/brand/Logo'

interface ConsentDetails {
  clientName: string
  scopes: string[]
}

function ConsentContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const authorizationId = searchParams.get('authorization_id')

  const [details, setDetails] = useState<ConsentDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!authorizationId) {
      setError('Missing authorization request. Start the connection from your MCP client.')
      return
    }

    const supabase = createClient()
    let cancelled = false

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (cancelled) return
      if (!user) {
        const next = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId!)}`
        router.replace(`/auth/login?next=${encodeURIComponent(next)}`)
        return
      }

      const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId!)
      if (cancelled) return
      if (error || !data) {
        setError(error?.message ?? 'Failed to load the authorization request.')
        return
      }
      if (!('authorization_id' in data)) {
        // Already consented — Supabase returns the redirect straight away.
        window.location.href = data.redirect_url
        return
      }
      setDetails({
        clientName: data.client?.name ?? 'Unknown application',
        scopes: (data.scope ?? '').split(' ').filter(Boolean),
      })
    }

    load()
    return () => {
      cancelled = true
    }
  }, [authorizationId, router])

  async function decide(approve: boolean) {
    if (!authorizationId) return
    setSubmitting(true)
    const supabase = createClient()
    const { data, error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true })

    if (error || !data) {
      setError(error?.message ?? 'Failed to submit your decision.')
      setSubmitting(false)
      return
    }
    window.location.href = data.redirect_url
  }

  return (
    <Card className="w-full max-w-md gap-5 shadow-xl shadow-primary/5">
      <CardHeader className="space-y-2 text-center">
        <div className="mb-3 flex items-center justify-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border bg-muted">
            <Bot className="size-5 text-muted-foreground" />
          </div>
          <ArrowLeftRight className="size-4 text-muted-foreground" />
          <LogoMark className="size-10 rounded-xl" />
        </div>
        <CardTitle className="text-xl font-semibold">Authorize access</CardTitle>
        <CardDescription>
          {details
            ? `${details.clientName} wants to access your Partycooler account`
            : 'Loading authorization request…'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {details && details.scopes.length > 0 && (
          <div className="rounded-xl border bg-muted/40 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Requested permissions</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {details.scopes.map((scope) => (
                <li key={scope} className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-primary" />
                  <code className="font-mono text-xs">{scope}</code>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          disabled={!details || submitting}
          onClick={() => decide(false)}
        >
          Deny
        </Button>
        <Button className="flex-1" disabled={!details || submitting} onClick={() => decide(true)}>
          {submitting ? 'Submitting…' : 'Approve'}
        </Button>
      </CardFooter>
    </Card>
  )
}

export default function ConsentPage() {
  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4">
      <div className="bg-grid mask-fade-b pointer-events-none absolute inset-0 opacity-50" />
      <div className="bg-glow pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-md">
        <Suspense fallback={null}>
          <ConsentContent />
        </Suspense>
      </div>
    </div>
  )
}
