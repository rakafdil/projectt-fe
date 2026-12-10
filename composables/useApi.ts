/**
 * Wrapper $fetch untuk API backend.
 * - Menambahkan baseURL dari runtimeConfig.public.apiBase
 * - Menambahkan Authorization Bearer dari cookie auth_token
 * - Saat 401: bersihkan sesi lalu redirect ke login
 */
export function useApi() {
  const config = useRuntimeConfig()
  const token = useCookie<string | null>('auth_token')

  async function apiFetch<T>(path: string, options: Parameters<typeof $fetch>[1] = {}): Promise<T> {
    const headers = new Headers((options.headers as HeadersInit) || {})
    if (token.value) {
      headers.set('Authorization', `Bearer ${token.value}`)
    }
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json')
    }

    try {
      return await $fetch<T>(path, {
        baseURL: config.public.apiBase as string,
        ...options,
        headers,
      })
    } catch (err: any) {
      // 401: sesi tidak valid -> bersihkan token dan arahkan ke login.
      if (err?.status === 401 || err?.statusCode === 401) {
        token.value = null
        if (import.meta.client) {
          const auth = useAuthStore()
          auth.clearSession()
          await navigateTo('/login')
        }
      }
      throw err
    }
  }

  return { apiFetch }
}
