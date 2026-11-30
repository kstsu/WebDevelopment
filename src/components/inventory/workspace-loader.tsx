import { Logo } from './logo'

// Full-screen loader shared by the /inventory route boundary and the app shell,
// so the hand-off between the two is visually seamless. CSS-only: renders on the server.
export function WorkspaceLoader({
  label = 'Loading inventory…',
  animateIntro = false,
  finishIntro = false,
}: {
  label?: string
  animateIntro?: boolean
  finishIntro?: boolean
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="workspace-loader fixed inset-0 z-50 min-h-svh bg-background text-foreground"
    >
      <div
        className={`splash-brand${animateIntro ? ' splash-brand-animate' : ''}${finishIntro ? ' splash-brand-exit' : ''}`}
        role="img"
        aria-label="naokoffi Inventory"
      >
        <span className="splash-logo relative inline-flex">
          <span className="splash-steam" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <Logo height={56} />
        </span>
        <div className="splash-title leading-none">
          <p className="text-2xl font-semibold tracking-tight">naokoffi</p>
          <p className="mt-1 text-sm text-muted-foreground">Inventory</p>
        </div>
      </div>
      <div className="loader-status flex w-56 flex-col items-center gap-5">
        {!finishIntro && (
          <div aria-hidden="true" className="relative h-0.5 w-full overflow-hidden rounded-full bg-foreground/10">
            <div className="loader-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-foreground" />
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {finishIntro ? 'Opening dashboard…' : label}
        </p>
      </div>
    </div>
  )
}
