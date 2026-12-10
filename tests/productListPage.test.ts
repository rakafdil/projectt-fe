import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, reactive, ref } from 'vue'
import { useProductListPage } from '~/composables/useProductListPage'

const assignedWarehouses = [
  { id: 1, code: 'JKT-01', name: 'Jakarta', is_active: true },
  { id: 3, code: 'BDG-01', name: 'Bandung', is_active: true },
]

vi.stubGlobal('computed', computed)
vi.stubGlobal('reactive', reactive)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', vi.fn())
vi.stubGlobal('onMounted', vi.fn())
vi.stubGlobal('onBeforeUnmount', vi.fn())

describe('useProductListPage warehouse filters', () => {
  beforeEach(() => {
    vi.stubGlobal('useAuthStore', () => ({
      warehouses: assignedWarehouses,
      role: 'staff',
    }))
    vi.stubGlobal('useProductListStore', () => ({
      getEntry: () => ({ data: null, fetchedAt: null, loading: false, error: null }),
      fetchList: vi.fn(),
      invalidate: vi.fn(),
    }))
    vi.stubGlobal('useApi', () => ({ apiFetch: vi.fn() }))
    vi.stubGlobal('useRoute', () => ({ query: {} }))
    vi.stubGlobal('useRouter', () => ({ replace: vi.fn() }))
  })

  it('only exposes warehouses assigned to the signed-in user', () => {
    const page = useProductListPage()

    expect(page.filteredWarehouses.map((warehouse) => warehouse.id)).toEqual([1, 3])

    page.warehouseQuery = 'JKT'
    expect(page.filteredWarehouses.map((warehouse) => warehouse.id)).toEqual([1])
  })
})
