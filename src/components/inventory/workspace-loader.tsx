import { Logo } from './logo'

// Full-screen loader shared by the /inventory route boundary and the app shell,
// so the hand-off between the two is visually seamless. CSS-only: renders on the server.
export function WorkspaceLoader({ label = 'Loading inventory…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 grid min-h-svh place-items-center bg-background text-foreground"
    >
      <div className="flex w-56 flex-col items-center gap-5">
        <Logo height={64} />
        <p className="sr-only">naokoffi</p>
        <div aria-hidden="true" className="relative h-0.5 w-full overflow-hidden rounded-full bg-foreground/10">
          <div className="loader-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  )
}
