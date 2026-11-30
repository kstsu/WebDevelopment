import { InventoryError } from '@/server/inventory/errors'
import { withProblemHandling } from '@/server/inventory/http'

// Wiping the shared database is not an in-app action: a café's real stock
// records live here. Re-seed a disposable database from a script instead.
export async function POST(request: Request) {
  return withProblemHandling(async () => {
    throw new InventoryError(405, 'reset_disabled', 'Resetting the shared inventory database is disabled.')
  }, request)
}
