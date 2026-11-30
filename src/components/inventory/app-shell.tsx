'use client'

import * as React from 'react'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { WorkspaceLoader } from './workspace-loader'
import { Brand } from './brand'
import { ThemeToggle } from './theme-toggle'
import { accountRoleLabels, canManageInventory, type AccountIdentity, type AccountSummary } from '@/lib/auth-types'
import { AccountsView } from '@/components/inventory/accounts-view'

import {
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Package,
  RotateCcw,
  Tags,
  Truck,
  Users,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { logoutAction } from '@/app/auth-actions'
import { databaseApiEnabled, setInventoryWriteAccess, useInventoryStore } from '@/lib/store'
import { toast } from 'sonner'
import type { Product, ViewId } from '@/lib/types'
import { StockDialog } from '@/components/inventory/stock-dialog'
import { DashboardView } from '@/components/inventory/dashboard-view'
import { ProductsView } from '@/components/inventory/products-view'
import { CategoriesView } from '@/components/inventory/categories-view'
import { SuppliersView } from '@/components/inventory/suppliers-view'
import { MovementsView } from '@/components/inventory/movements-view'

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'movements', label: 'Inventory History', icon: ArrowLeftRight },
  { id: 'accounts', label: 'Accounts', icon: Users },
]

const VIEW_META: Record<ViewId, { title: string; subtitle: string }> = {
  accounts: { title: 'Accounts', subtitle: 'Manage staff access to your inventory' },
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of inventory health and recent activity',
  },
  products: {
    title: 'Products',
    subtitle: 'Manage your product catalog and stock levels',
  },
  categories: {
    title: 'Categories',
    subtitle: 'Organize products into groups',
  },
  suppliers: {
    title: 'Suppliers',
    subtitle: 'Vendor directory and contact details',
  },
  movements: {
    title: 'Inventory History',
    subtitle: 'Review every change made to your inventory',
  },
}

export type QuickStockFn = (product: Product, mode: 'IN' | 'OUT') => void

// ─── Nav list (shared between sidebar and mobile sheet) ─────────────────────

function NavList({
  active,
  canManage,
  onSelect,
}: {
  active: ViewId
  canManage: boolean
  onSelect: (id: ViewId) => void
}) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.filter((item) => canManage || item.id !== 'accounts').map(({ id, label, icon: Icon }) => {
        const isActive = id === active
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              isActive
                ? 'bg-primary font-medium text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </nav>
  )
}

function SignedInSummary({ user, canManage }: { user: AccountIdentity; canManage: boolean }) {
  return (
    <div className="mb-3 rounded-md border border-sidebar-border bg-background px-3 py-2">
      <p className="truncate text-sm font-medium" title={user.email}>{user.email}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {accountRoleLabels[user.role]} · {canManage ? 'Can edit inventory' : 'View only'}
      </p>
    </div>
  )
}

// ─── Reset demo data button ─────────────────────────────────────────────────

function ResetDataButton({ full }: { full?: boolean }) {
  const resetData = useInventoryStore((s) => s.resetData)
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={full ? 'w-full justify-start gap-2' : 'gap-2'}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset sample inventory
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset sample inventory?</AlertDialogTitle>
          <AlertDialogDescription>
            This will restore the cafe sample catalog — products, categories,
            suppliers and stock history — replacing everything you changed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              resetData()
              toast.success('Cafe sample inventory has been restored.')
            }}
          >
            Reset everything
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// ─── Workspace readiness ────────────────────────────────────────────────────
// The loader stays up until the saved inventory is restored (and, with the
// database enabled, fetched). A short floor keeps it from flashing on fast loads.

const MIN_LOADER_MS = 450
const EASE_OUT = [0.16, 1, 0.3, 1] as const
const EASE_IN = [0.4, 0, 1, 1] as const

function waitForLocalInventory() {
  if (useInventoryStore.persist.hasHydrated()) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const unsubscribe = useInventoryStore.persist.onFinishHydration(() => {
      unsubscribe()
      resolve()
    })
  })
}

function useWorkspaceReady() {
  const [ready, setReady] = useState(false)
  React.useEffect(() => {
    let cancelled = false
    const minDelay = new Promise((resolve) => window.setTimeout(resolve, MIN_LOADER_MS))
    const inventory = waitForLocalInventory().then(async () => {
      if (!databaseApiEnabled) {
        toast.info('Using browser storage', {
          description: 'MongoDB API sync is disabled. Configure the database environment variables to enable it.',
        })
        return
      }
      try {
        await useInventoryStore.getState().hydrateFromApi()
      } catch (error: unknown) {
        toast.error('Could not connect to the inventory database', {
          description: error instanceof Error ? error.message : 'Please try again shortly.',
        })
      }
    })
    void Promise.all([minDelay, inventory]).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return ready
}

// ─── App shell ──────────────────────────────────────────────────────────────

export function AppShell({ user, initialView = 'dashboard', accounts = [] }: { user: AccountIdentity & { fullName?: string }; initialView?: ViewId; accounts?: AccountSummary[] }) {
  const canManage = canManageInventory(user.role)
  React.useEffect(() => {
    setInventoryWriteAccess(canManage, { email: user.email, name: user.fullName || user.email })
    return () => setInventoryWriteAccess(false)
  }, [canManage, user.email, user.fullName])
  const [selectedView, setView] = useState<ViewId>(initialView)
  const view = !canManage && selectedView === 'accounts' ? 'dashboard' : selectedView
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [stockTarget, setStockTarget] = useState<{
    product: Product
    mode: 'IN' | 'OUT'
  } | null>(null)
  const ready = useWorkspaceReady()
  const reduceMotion = useReducedMotion()

  const openQuickStock: QuickStockFn = React.useCallback((product, mode) => {
    setStockTarget({ product, mode })
  }, [])

  // Each tab gets a browser history entry (same URL), so Back returns to the
  // previous tab instead of leaving the workspace.
  React.useEffect(() => {
    window.history.replaceState({ ...window.history.state, inventoryView: initialView }, '')
    const onPopState = (event: PopStateEvent) => {
      const previous = (event.state as { inventoryView?: ViewId } | null)?.inventoryView
      if (previous && previous in VIEW_META) setView(previous)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [initialView])

  // "/" jumps to the search box on views that have one (not while typing).
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
      const search = document.querySelector<HTMLInputElement>('input[data-search-shortcut]')
      if (!search) return
      event.preventDefault()
      search.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const selectView = (id: ViewId) => {
    if (id === 'accounts' && !canManage) return
    if (id !== view) window.history.pushState({ ...window.history.state, inventoryView: id }, '')
    setView(id)
    setMobileNavOpen(false)
  }

  const loaderExit = (
    <AnimatePresence>
      {!ready && (
        <motion.div key="workspace-loader" exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE_IN }}>
          <WorkspaceLoader />
        </motion.div>
      )}
    </AnimatePresence>
  )

  // Same tree position in both branches, so the loader's exit fade can play.
  if (!ready) return <>{loaderExit}</>

  const meta = VIEW_META[view]
  // Entrance after sign-in: sidebar, then header, then content. Reduced motion keeps only the fade.
  const enter = (delay: number, offset: { x?: number; y?: number }) => ({
    initial: { opacity: 0, x: reduceMotion ? 0 : offset.x ?? 0, y: reduceMotion ? 0 : offset.y ?? 0 },
    animate: { opacity: 1, x: 0, y: 0 },
    transition: { duration: reduceMotion ? 0.1 : 0.32, delay: reduceMotion ? 0 : delay, ease: EASE_OUT },
  })

  return (
    <>
      {loaderExit}
      <div className="min-h-screen bg-transparent">
      {/* Desktop sidebar */}
      <motion.aside {...enter(0.05, { x: -16 })} className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-20 items-center border-b border-sidebar-border/80 px-5">
          <Brand />
        </div>
        <div className="px-5 pb-2 pt-7">
          <p className="eyebrow">Workspace</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
          <NavList active={view} canManage={canManage} onSelect={selectView} />
        </div>
        <div className="border-t border-sidebar-border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Appearance</p>
            <ThemeToggle />
          </div>
          <SignedInSummary user={user} canManage={canManage} />
          {canManage && !databaseApiEnabled && <ResetDataButton full />}
          <form action={logoutAction}><Button type="submit" variant="ghost" className="w-full justify-start">Sign out</Button></form>
        </div>
      </motion.aside>

      {/* Content column */}
      <motion.div {...enter(0.12, { y: 12 })} className="flex min-h-screen flex-col lg:pl-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-background px-4 lg:hidden">
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open navigation menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="h-16 justify-center border-b px-5">
                <SheetTitle asChild>
                  <div>
                    <Brand />
                  </div>
                </SheetTitle>
                <SheetDescription className="sr-only">Main navigation menu</SheetDescription>
              </SheetHeader>
              <div className="flex h-full flex-col">
                <div className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
                  <NavList active={view} canManage={canManage} onSelect={selectView} />
                </div>
                <div className="border-t p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Appearance</p>
                    <ThemeToggle />
                  </div>
                  <SignedInSummary user={user} canManage={canManage} />
                  {canManage && !databaseApiEnabled && <ResetDataButton full />}
                  <form action={logoutAction}><Button type="submit" variant="ghost" className="w-full justify-start">Sign out</Button></form>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <Brand />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>

        {/* Page header */}
        <div className="border-b border-border bg-background px-4 py-8 md:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
             <p className="eyebrow">
               naokoffi <span className="mx-1 text-muted-foreground/50">/</span> {view === 'accounts' ? 'Administration' : 'Operations'}
             </p>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight md:text-3xl">
              {meta.title}
            </h1>
            <p className="mt-2 max-w-prose text-sm text-muted-foreground">{meta.subtitle}</p>
          </div>
        </div>

        {/* View content */}
        <main className="flex-1 px-4 py-8 md:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
                exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_IN } }}
              >
                {view === 'dashboard' && (
                  <DashboardView onNavigate={selectView} onQuickStock={canManage ? openQuickStock : undefined} />
                )}
                {view === 'products' && <ProductsView onQuickStock={canManage ? openQuickStock : undefined} />}
                {view === 'categories' && <CategoriesView canManage={canManage} />}
                {view === 'suppliers' && <SuppliersView canManage={canManage} />}
                {view === 'accounts' && canManage && <AccountsView accounts={accounts} user={user} />}
                {view === 'movements' && <MovementsView />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

      </motion.div>

      {/* Quick stock dialog, shared by dashboard + products views */}
      {canManage && stockTarget && <StockDialog
        open={!!stockTarget}
        product={stockTarget?.product ?? null}
        mode={stockTarget?.mode ?? 'IN'}
        onClose={() => setStockTarget(null)}
      />}
    </div>
    </>
  )
}
