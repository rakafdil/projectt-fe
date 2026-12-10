import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { buildProductListKey } from '~/utils/cacheKey'
import { useProductListStore } from '~/stores/productList'
import { buildProductListQuery, parseProductListQuery } from '~/utils/productListQuery'

const apiFetchMock = vi.fn()

vi.stubGlobal('useRuntimeConfig', () => ({
  public: {
    apiBase: 'http://localhost:8000',
    listCacheTtlSeconds: 120,
  },
}))

vi.stubGlobal('useApi', () => ({
  apiFetch: apiFetchMock,
}))

function makeResponse(page = 1) {
  return {
    current_page: page,
    data: [{ id: 1, sku: 'PRD-000001', name: 'Item', category_id: 1, unit: 'pcs', reorder_level: 10, is_active: true, stocks: [] }],
    last_page: 1,
    per_page: 15,
    total: 1,
  }
}

describe('buildProductListKey', () => {
  it('normalizes order and drops empty values', () => {
    const a = buildProductListKey({ category_id: 2, warehouse_id: 1, page: 1, per_page: 15 })
    const b = buildProductListKey({ per_page: 15, page: 1, warehouse_id: 1, category_id: 2 })
    const c = buildProductListKey({ warehouse_id: 1, category_id: 2, page: 1, per_page: 15, search: '' as any })

    expect(a).toBe(b)
    expect(a).toBe(c)
  })

  it('different filters/page/per_page produce different keys', () => {
    const base = { category_id: 1, warehouse_id: 1, page: 1, per_page: 15 }
    const diffCategory = buildProductListKey({ ...base, category_id: 2 })
    const diffWarehouse = buildProductListKey({ ...base, warehouse_id: 2 })
    const diffPage = buildProductListKey({ ...base, page: 2 })
    const diffPerPage = buildProductListKey({ ...base, per_page: 25 })

    expect(new Set([buildProductListKey(base), diffCategory, diffWarehouse, diffPage, diffPerPage]).size).toBe(5)
  })

  it('includes normalized search text in the key', () => {
    const base = { category_id: 1, warehouse_id: 1, page: 1, per_page: 15 }

    expect(buildProductListKey({ ...base, search: '  wrench  ' })).toBe(
      buildProductListKey({ ...base, search: 'wrench' }),
    )
    expect(buildProductListKey({ ...base, search: 'wrench' })).not.toBe(
      buildProductListKey({ ...base, search: 'bolt' }),
    )
  })
})

describe('product list URL query', () => {
  it('parses filters and preserves an out-of-scope warehouse id for backend validation', () => {
    expect(parseProductListQuery({
      category_id: '2',
      warehouse_id: '999',
      search: '  wrench  ',
      page: '3',
      per_page: '25',
    })).toEqual({
      category_id: 2,
      warehouse_id: 999,
      search: 'wrench',
      page: 3,
      per_page: 25,
    })
  })

  it('normalizes invalid parameters and serializes defaults with active filters', () => {
    const filters = parseProductListQuery({
      category_id: '0',
      warehouse_id: 'invalid',
      search: ' ',
      page: '-1',
      per_page: '1000',
    })

    expect(buildProductListQuery(filters, { tab: 'inventory' })).toEqual({
      tab: 'inventory',
      page: '1',
      per_page: '15',
    })
  })
})

describe('useProductListStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiFetchMock.mockReset()
  })

  it('returns stored data within TTL without new request', async () => {
    apiFetchMock.mockResolvedValueOnce(makeResponse(1))
    const store = useProductListStore()
    const filters = { category_id: 1, warehouse_id: 1, page: 1, per_page: 15 }

    const first = await store.fetchList(filters)
    const second = await store.fetchList(filters)

    expect(first).toEqual(second)
    expect(apiFetchMock).toHaveBeenCalledTimes(1)
  })

  it('refetches after TTL expires', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))

    apiFetchMock.mockResolvedValue(makeResponse(1))
    const store = useProductListStore()
    const filters = { category_id: 1, warehouse_id: 1, page: 1, per_page: 15 }

    await store.fetchList(filters)
    expect(apiFetchMock).toHaveBeenCalledTimes(1)

    // masih dalam TTL (120 detik)
    vi.setSystemTime(new Date('2026-01-01T00:01:59Z'))
    await store.fetchList(filters)
    expect(apiFetchMock).toHaveBeenCalledTimes(1)

    // lewat TTL
    vi.setSystemTime(new Date('2026-01-01T00:02:01Z'))
    await store.fetchList(filters)
    expect(apiFetchMock).toHaveBeenCalledTimes(2)

    vi.useRealTimers()
  })

  it('uses different entries for different filters/page/per_page', async () => {
    apiFetchMock
      .mockResolvedValueOnce({ ...makeResponse(1), total: 1 })
      .mockResolvedValueOnce({ ...makeResponse(2), total: 2 })

    const store = useProductListStore()
    await store.fetchList({ category_id: 1, warehouse_id: 1, page: 1, per_page: 15 })
    await store.fetchList({ category_id: 1, warehouse_id: 1, page: 2, per_page: 15 })

    expect(apiFetchMock).toHaveBeenCalledTimes(2)
    expect(store.getEntry({ category_id: 1, warehouse_id: 1, page: 1, per_page: 15 }).data?.total).toBe(1)
    expect(store.getEntry({ category_id: 1, warehouse_id: 1, page: 2, per_page: 15 }).data?.total).toBe(2)
  })

  it('fetches and caches different search queries separately', async () => {
    apiFetchMock
      .mockResolvedValueOnce({ ...makeResponse(1), data: [{ id: 1, sku: 'PRD-000001' }] })
      .mockResolvedValueOnce({ ...makeResponse(1), data: [{ id: 2, sku: 'PRD-000010' }] })

    const store = useProductListStore()
    const base = { category_id: null, warehouse_id: null, page: 1, per_page: 15 }

    const first = await store.fetchList({ ...base, search: '  PRD-000001  ' })
    const second = await store.fetchList({ ...base, search: 'PRD-000010' })

    expect(apiFetchMock).toHaveBeenCalledTimes(2)
    expect(apiFetchMock.mock.calls[0][1].query).toMatchObject({ search: 'PRD-000001' })
    expect(apiFetchMock.mock.calls[1][1].query).toMatchObject({ search: 'PRD-000010' })
    expect(first.data[0].sku).toBe('PRD-000001')
    expect(second.data[0].sku).toBe('PRD-000010')
  })

  it('dedupes concurrent fetch for the same key', async () => {
    let resolveFetch!: (v: any) => void
    apiFetchMock.mockImplementation(() => new Promise((resolve) => { resolveFetch = resolve }))

    const store = useProductListStore()
    const filters = { category_id: null, warehouse_id: null, page: 1, per_page: 15 }

    const p1 = store.fetchList(filters)
    const p2 = store.fetchList(filters)

    expect(apiFetchMock).toHaveBeenCalledTimes(1)
    resolveFetch(makeResponse(1))

    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1).toEqual(r2)
  })

  it('invalidates affected warehouse entries and keeps others', async () => {
    apiFetchMock.mockResolvedValue(makeResponse(1))
    const store = useProductListStore()

    await store.fetchList({ category_id: null, warehouse_id: 1, page: 1, per_page: 15 }) // gudang 1
    await store.fetchList({ category_id: null, warehouse_id: 2, page: 1, per_page: 15 }) // gudang 2
    await store.fetchList({ category_id: null, warehouse_id: null, page: 1, per_page: 15 }) // semua gudang
    expect(apiFetchMock).toHaveBeenCalledTimes(3)

    // movement di gudang 1: harus invalidate gudang 1 dan "semua gudang", tapi bukan gudang 2
    store.invalidate([1])

    await store.fetchList({ category_id: null, warehouse_id: 2, page: 1, per_page: 15 }) // masih fresh
    await store.fetchList({ category_id: null, warehouse_id: 1, page: 1, per_page: 15 }) // harus refetch
    await store.fetchList({ category_id: null, warehouse_id: null, page: 1, per_page: 15 }) // harus refetch

    expect(apiFetchMock).toHaveBeenCalledTimes(5)
  })

  it('last updated (fetchedAt) is set on fetch and changes on refetch', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    apiFetchMock.mockResolvedValue(makeResponse(1))

    const store = useProductListStore()
    const filters = { category_id: null, warehouse_id: null, page: 1, per_page: 15 }
    await store.fetchList(filters)
    const firstFetchedAt = store.getEntry(filters).fetchedAt

    // dalam TTL, fetchedAt tidak berubah
    vi.setSystemTime(new Date('2026-01-01T00:00:30Z'))
    await store.fetchList(filters)
    expect(store.getEntry(filters).fetchedAt).toBe(firstFetchedAt)

    // force refetch -> fetchedAt berubah
    vi.setSystemTime(new Date('2026-01-01T00:00:40Z'))
    await store.fetchList(filters, { force: true })
    expect(store.getEntry(filters).fetchedAt).toBe(new Date('2026-01-01T00:00:40Z').getTime())

    vi.useRealTimers()
  })
})
