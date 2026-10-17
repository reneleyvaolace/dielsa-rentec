import { createBrowserClient } from '@supabase/ssr'

/**
 * Fetch con retry automático para errores transitorios de Supabase
 * (ej. 521 service unavailable). Patrón extraído de OXEN Produccion.
 */
async function fetchWithRetry(input: RequestInfo | URL, init?: RequestInit, retries = 2, delay = 3000): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch (err: any) {
    if (retries > 0 && (err?.message?.includes('521') || err?.name === 'TypeError')) {
      await new Promise((resolve) => setTimeout(resolve, delay))
      return fetchWithRetry(input, init, retries - 1, delay)
    }
    throw err
  }
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export { fetchWithRetry }
