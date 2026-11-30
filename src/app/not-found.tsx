import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/inventory/logo'

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-background p-4 text-foreground">
      <section className="w-full max-w-md text-center">
        <Logo height={64} className="mx-auto text-foreground" />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page does not exist or was moved. Return to the inventory workspace to continue.
        </p>
        <Button asChild className="mt-6">
          <Link href="/inventory">Go to inventory</Link>
        </Button>
      </section>
    </main>
  )
}
