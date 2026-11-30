import { redirect } from 'next/navigation'
import { currentAccount, requiresPasswordChange } from '@/server/auth'
import { LoginForm } from '@/components/auth/login-form'

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string; passwordChanged?: string; email?: string }> }) {
  if (await currentAccount()) redirect('/inventory')
  if (await requiresPasswordChange()) redirect('/change-password')
  const params = await searchParams
  const email = typeof params.email === 'string' ? params.email.slice(0, 254) : ''
  return <main className="grid min-h-svh place-items-center p-4"><LoginForm failed={params.error === 'credentials'} passwordChanged={params.passwordChanged === '1'} email={email} /></main>
}
