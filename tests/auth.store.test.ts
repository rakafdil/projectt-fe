import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useProductListStore } from '~/stores/productList'
import { useAuthStore } from '~/stores/auth'

const apiFetchMock = vi.fn()
const cookieRef = { value: null as string | null }

vi.stubGlobal('useRuntimeConfig', () => ({
  public: { apiBase: 'http://localhost:8000', listCacheTtlSeconds: 120 },
}))
vi.stubGlobal('useApi', () => ({ apiFetch: apiFetchMock }))
vi.stubGlobal('useCookie', () => cookieRef)
vi.stubGlobal('navigateTo', vi.fn())

const userA = { id: 1, name: 'A', email: 'a@example.test', role: 'staff', warehouses: [{ id: 1, name: 'JKT', code: 'JKT-01', is_active: true }] }
const userB = { id: 2, name: 'B', email: 'b@example.test', role: 'staff', warehouses: [{ id: 2, name: 'SBY', code: 'SBY-01', is_active: true }] }

describe('auth store clears product cache on user switch/logout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiFetchMock.mockReset()
    cookieRef.value = null
  })

  it('clears product list store on logout', async () => {
    const auth = useAuthStore()
    const list = useProductListStore()

    // seed fake cache entry
    list.entries['k'] = { data: { current_page: 1, data: [], last_page: 1, per_page: 15, total: 0 }, fetchedAt: Date.now(), loading: false, error: null }
    auth.user = userA as any
    cookieRef.value = 'token'

    apiFetchMock.mockResolvedValueOnce({ message: 'ok' }) // logout call
    await auth.logout()

    expect(auth.user).toBeNull()
    expect(cookieRef.value).toBeNull()
    expect(Object.keys(list.entries)).toHaveLength(0)
  })

  it('clears product list store before loading new user on login (switch user)', async () => {
    const auth = useAuthStore()
    const list = useProductListStore()

    // simulate user A already had cache
    list.entries['k'] = { data: { current_page: 1, data: [], last_page: 1, per_page: 15, total: 0 }, fetchedAt: Date.now(), loading: false, error: null }

    apiFetchMock.mockResolvedValueOnce({ token: 'new-token', user: userB })
    await auth.login('b@example.test', 'password')

    // after login as B, old cache must be gone
    expect(Object.keys(list.entries)).toHaveLength(0)
    expect(auth.user?.email).toBe('b@example.test')
    expect(cookieRef.value).toBe('new-token')
  })
})
