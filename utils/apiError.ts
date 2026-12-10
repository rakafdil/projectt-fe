import type { ApiErrorData } from '~/types/api'

/** Ambil pesan error yang manusiawi dari error $fetch. */
export function getApiErrorMessage(err: unknown, fallback = 'Terjadi kesalahan.'): string {
  const e = err as { data?: ApiErrorData; message?: string; statusCode?: number; status?: number }
  const data = e?.data
  if (data?.errors) {
    const first = Object.values(data.errors).flat().find(Boolean)
    if (first) return String(first)
  }
  if (data?.message) return data.message
  // Network / fetch error
  if (e?.message && !String(e.message).includes('FetchError')) return e.message
  if ((e as any)?.name === 'FetchError' || (e as any)?.cause) return 'Tidak bisa terhubung ke server.'
  return fallback
}
