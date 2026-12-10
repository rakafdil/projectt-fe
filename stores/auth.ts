import { defineStore, getActivePinia } from 'pinia'
import type { AuthUser, LoginResponse, MeResponse, Warehouse } from '~/types/api'
import { getApiErrorMessage } from '~/utils/apiError'

/**
 * Auth store: sumber kebenaran untuk user, role, dan gudang yang boleh diakses.
 * - Simpan token di cookie (auth_token) agar sesi bertahan saat refresh.
 * - Kosongkan SEMUA store data saat logout / ganti user supaya tidak bocor antar user.
 */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as AuthUser | null,
    hydrated: false,
    loading: false,
    error: null as string | null,
  }),

  getters: {
    isLoggedIn: (state) => !!state.user,
    role: (state) => state.user?.role ?? null,
    warehouses: (state): Warehouse[] => state.user?.warehouses ?? [],
    warehouseIds: (state): number[] => (state.user?.warehouses ?? []).map((w) => w.id),
    isManager: (state) => state.user?.role === 'manager',
    isAuditor: (state) => state.user?.role === 'auditor',
    isPurchasing: (state) => state.user?.role === 'purchasing',
    canRecordMovement: (state) => state.user?.role === 'staff' || state.user?.role === 'manager',
    canTransfer: (state) => state.user?.role === 'manager',
    canAdjust: (state) => state.user?.role === 'manager',
    canViewLowStock: (state) => state.user?.role === 'purchasing' || state.user?.role === 'manager',
    canViewMovements: (state) => state.user?.role === 'auditor' || state.user?.role === 'manager',
  },

  actions: {
    /** Hapus state auth lokal + cookie token. Tidak memanggil API. */
    clearSession() {
      const token = useCookie<string | null>('auth_token')
      token.value = null
      this.user = null
      this.error = null
      this.hydrated = true
    },

    /**
     * Kosongkan semua store yang menyimpan data scoped user.
     * Dipanggil saat logout dan saat ganti user untuk mencegah kebocoran data.
     */
    clearAllAppStores() {
      // Reset store daftar produk (cache) jika sudah terdaftar.
      const productList = useProductListStoreSafe()
      productList?.$reset()
    },

    async login(email: string, password: string) {
      this.loading = true
      this.error = null
      const { apiFetch } = useApi()
      const tokenCookie = useCookie<string | null>('auth_token')

      // Penting: kosongkan cache/data user sebelumnya sebelum memuat user baru.
      this.clearAllAppStores()
      this.clearSession()
      this.hydrated = false

      try {
        const res = await apiFetch<LoginResponse>('/api/login', {
          method: 'POST',
          body: { email, password },
        })
        tokenCookie.value = res.token
        this.user = res.user
        this.hydrated = true
        return res.user
      } catch (err) {
        this.error = getApiErrorMessage(err, 'Login gagal.')
        this.clearSession()
        throw err
      } finally {
        this.loading = false
      }
    },

    async logout() {
      const { apiFetch } = useApi()
      try {
        // Best effort: hapus token di server.
        if (useCookie<string | null>('auth_token').value) {
          await apiFetch('/api/logout', { method: 'POST' })
        }
      } catch {
        // Abaikan error logout; sesi lokal tetap harus dibersihkan.
      } finally {
        this.clearAllAppStores()
        this.clearSession()
      }
    },

    /**
     * Hydrate sesi dari cookie token (dipakai saat refresh halaman / guard).
     * Jika token tidak valid, sesi dibersihkan.
     */
    async hydrate() {
      const tokenCookie = useCookie<string | null>('auth_token')
      if (!tokenCookie.value) {
        this.clearAllAppStores()
        this.clearSession()
        return null
      }
      if (this.user) {
        this.hydrated = true
        return this.user
      }

      this.loading = true
      this.error = null
      const { apiFetch } = useApi()
      try {
        const res = await apiFetch<MeResponse>('/api/me')
        this.user = res.data
        this.hydrated = true
        return this.user
      } catch {
        // Token invalid/expired.
        this.clearAllAppStores()
        this.clearSession()
        return null
      } finally {
        this.loading = false
      }
    },
  },
})

/**
 * Ambil product list store secara aman (mungkin belum terdaftar saat awal).
 * Pakai registry Pinia agar tidak ada import langsung ke store yang belum dibuat.
 */
function useProductListStoreSafe(): { $reset: () => void } | null {
  try {
    const pinia = getActivePinia() as any
    // 'productList' adalah id store yang dipakai di stores/productList.ts
    return pinia?._s?.get('productList') ?? null
  } catch {
    return null
  }
}
