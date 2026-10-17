import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

const IS_DEV_AUTH = process.env.NEXT_PUBLIC_DEV_AUTH === 'true'

const DEV_USER_ID = '11111111-1111-1111-1111-111111111111'

export async function GET(request: NextRequest) {
  let userId: string | null = null
  let role: string | null = null
  let plazaId: string | null = null

  if (IS_DEV_AUTH) {
    userId = DEV_USER_ID
    role = 'supervisor'
    plazaId = null
  } else {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
        },
      }
    )
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (error || !user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    userId = user.id

    const { data: profile } = await supabase
      .from('usuarios')
      .select('role, plaza_id')
      .eq('supabase_auth_id', user.id)
      .single()
    if (profile) {
      role = profile.role
      plazaId = profile.plaza_id
    }
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
      },
    }
  )

  let query = supabase.from('presupuestos').select('*, plazas(nombre)')
  if (!IS_DEV_AUTH && role !== 'supervisor' && plazaId) {
    query = query.eq('plaza_id', plazaId)
  }

  const { data, error } = await query.order('creado_en', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data: data || [] })
}

export async function POST(request: NextRequest) {
  let userId: string | null = null
  let role: string | null = null
  let plazaId: string | null = null

  if (IS_DEV_AUTH) {
    userId = DEV_USER_ID
    role = 'supervisor'
    plazaId = null
  } else {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
        },
      }
    )
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (error || !user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    userId = user.id

    const { data: profile } = await supabase
      .from('usuarios')
      .select('role, plaza_id')
      .eq('supabase_auth_id', user.id)
      .single()
    if (profile) {
      role = profile.role
      plazaId = profile.plaza_id
    }
  }

  const body = await request.json()
  const { plaza_id, monto, periodo, fecha_inicio, fecha_fin } = body

  if (!plaza_id || !monto || !periodo) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  // Si no es supervisor, validar que pertenece a su plaza
  if (!IS_DEV_AUTH && role !== 'supervisor' && plazaId && plaza_id !== plazaId) {
    return NextResponse.json({ error: 'No autorizado para esta plaza' }, { status: 403 })
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
      },
    }
  )

  const { data, error } = await supabase
    .from('presupuestos')
    .insert({
      plaza_id,
      monto,
      periodo,
      fecha_inicio,
      fecha_fin,
      creado_por: userId,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data }, { status: 201 })
}
