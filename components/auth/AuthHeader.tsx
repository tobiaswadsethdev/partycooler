interface AuthHeaderProps {
  title: string
  description: React.ReactNode
  icon?: React.ReactNode
}

export function AuthHeader({ title, description, icon }: AuthHeaderProps) {
  return (
    <div className="mb-8 space-y-2">
      {icon && <div className="mb-5">{icon}</div>}
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground text-pretty">{description}</p>
    </div>
  )
}

export function AuthFooter({ children }: { children: React.ReactNode }) {
  return <p className="mt-8 text-center text-sm text-muted-foreground">{children}</p>
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  )
}
