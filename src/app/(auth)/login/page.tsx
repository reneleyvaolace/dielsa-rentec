import { LoginForm } from './LoginForm'

interface LoginPageProps {
  searchParams: Promise<{ redirect?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedSearchParams = await searchParams
  const redirect = resolvedSearchParams.redirect || '/dashboard'

  return <LoginForm redirect={redirect} />
}