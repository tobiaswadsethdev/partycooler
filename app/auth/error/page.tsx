import Link from 'next/link'
import { AlertTriangle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AuthHeader } from '@/components/auth/AuthHeader'

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>
}) {
  const { message } = await searchParams

  return (
    <>
      <AuthHeader
        icon={
          <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 ring-1 ring-inset ring-destructive/20">
            <AlertTriangle className="size-6 text-destructive" />
          </div>
        }
        title="Authentication error"
        description={message ?? 'Something went wrong during authentication. Please try again.'}
      />
      <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
        If the problem persists, please contact support.
      </div>
      <Button variant="outline" size="lg" className="mt-6 w-full" asChild>
        <Link href="/auth/login">
          <ArrowLeft />
          Back to sign in
        </Link>
      </Button>
    </>
  )
}
