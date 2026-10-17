import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const IS_DEV_AUTH = process.env.NEXT_PUBLIC_DEV_AUTH === 'true'

// Usuario dev por defecto para modo desarrollo (sin Supabase real)
const DEV_USER_ID = '11111111-1111-1111-1111-111111111111'
const DEV_PROFILE = {
  role: 'supervisor' as const,
  plaza_id: null as string | null,
  cuadrilla_id: null as string | null,
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Avoid writing any logic between createServerClient and
  // supabase.auth.getUser(). A simple await supabase.auth.getUser() is fine.
  let user: { id: string } | null = null
  if (IS_DEV_AUTH) {
    // Modo desarrollo: simular usuario supervisor autenticado
    user = { id: DEV_USER_ID }
  } else {
    const {
      data: { user: u },
    } = await supabase.auth.getUser()
    user = u
  }

  // Define protected routes
  const protectedRoutes = ['/dashboard', '/operador', '/finanzas', '/cuadrillas', '/reportes', '/admin', '/economico']
  const isProtectedRoute = protectedRoutes.some(route => request.nextUrl.pathname.startsWith(route))

  if (isProtectedRoute && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  // Role-based access control
  if (user && isProtectedRoute) {
    let role: string | null = null
    let plaza_id: string | null = null
    let cuadrilla_id: string | null = null

    if (IS_DEV_AUTH) {
      // Modo desarrollo: usar perfil supervisor por defecto
      role = DEV_PROFILE.role
      plaza_id = DEV_PROFILE.plaza_id
      cuadrilla_id = DEV_PROFILE.cuadrilla_id
    } else {
      const { data: profile } = await supabase
        .from('usuarios')
        .select('role, plaza_id, cuadrilla_id')
        .eq('supabase_auth_id', user.id)
        .single()

      if (profile) {
        role = profile.role
        plaza_id = profile.plaza_id
        cuadrilla_id = profile.cuadrilla_id
      }
    }

    if (role) {
      // Supervisor: acceso total
      if (role === 'supervisor') {
        return supabaseResponse
      }

      // Operador: solo su plaza
      if (role === 'operador') {
        if (request.nextUrl.pathname.startsWith('/finanzas') ||
            request.nextUrl.pathname.startsWith('/admin')) {
          const url = request.nextUrl.clone()
          url.pathname = '/dashboard'
          return NextResponse.redirect(url)
        }
      }

      // Finanzas: solo facturación y reportes
      if (role === 'finanzas') {
        if (request.nextUrl.pathname.startsWith('/cuadrillas') ||
            request.nextUrl.pathname.startsWith('/admin') ||
            request.nextUrl.pathname.startsWith('/operador')) {
          const url = request.nextUrl.clone()
          url.pathname = '/finanzas'
          return NextResponse.redirect(url)
        }
      }
    }
  }

  return supabaseResponse
}