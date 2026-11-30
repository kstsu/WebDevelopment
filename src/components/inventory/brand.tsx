import { Logo } from './logo'

export function Brand() {
  return (
    <div className="flex w-full items-center justify-center gap-2.5">
      <Logo height={30} className="text-foreground" />
      <div className="leading-none">
        <p className="text-lg font-semibold tracking-tight text-foreground">naokoffi</p>
        <p className="mt-1 text-xs text-muted-foreground">Inventory</p>
      </div>
    </div>
  )
}
