import Link from 'next/link'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AuthHeader } from '@/components/auth/AuthHeader'

export default function SignUpSuccessPage() {
  return (
    <>
      <AuthHeader
        icon={
          <div className="flex size-12 items-center justify-center rounded-xl bg-success/10 ring-1 ring-inset ring-success/20">
            <MailCheck className="size-6 text-success" />
          </div>
        }
        title="Check your inbox"
        description="We've sent you a confirmation link. Click it to activate your account and get started."
      />
      <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
        Didn&apos;t receive an email? Check your spam folder or try signing up again.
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
