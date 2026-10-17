import { createClient } from '@supabase/supabase-js'

/**
 * Cliente administrativo de Supabase que bypassea RLS usando service_role_key.
 * Solo debe usarse en Server Components o API routes del servidor.
 * Nunca exponer esta clave al cliente.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}
