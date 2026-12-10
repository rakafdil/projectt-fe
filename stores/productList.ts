import { defineStore } from 'pinia'
import type { PaginatedResponse, Product, ProductListFilters } from '~/types/api'
import { buildProductListKey, parseProductListKey } from '~/utils/cacheKey'
import { getApiErrorMessage } from '~/utils/apiError'

export interface ProductListEntry {
  data: PaginatedResponse<Product> | null
  fetchedAt: number | null // epoch ms; sumber "last updated"
  loading: boolean
  error: string | null
}

function emptyEntry(): ProductListEntry {
  return { data: null, fetchedAt: null, loading: false, error: null }
}

/**
 * Cache daftar produk di FE, di-key per kombinasi filter.
 * - TTL dibaca dari runtimeConfig.public.listCacheTtlSeconds (tidak hardcode).
 * - Entry fresh = fetchedAt ada dan belum melewati TTL.
 * - Request ganda untuk key yang sama di-dedupe via inFlight map.
 * - Store ini HARUS di-reset saat logout/ganti user (lihat auth store).
 */
export const useProductListStore = defineStore('productList', {
  state: () => ({
    entries: {} as Record<string, ProductListEntry>,
    // Promise in-flight per key (bukan data cache; untuk dedupe request).
    inFlight: {} as Record<string, Promise<PaginatedResponse<Product>> | undefined>,
  }),

  getters: {
    ttlMs(): number {
      const config = useRuntimeConfig()
      const seconds = Number(config.public.listCacheTtlSeconds ?? 120)
      return seconds * 1000
    },
  },

  actions: {
    /** Buat key stabil dari filter. */
    keyFor(filters: ProductListFilters): string {
      return buildProductListKey(filters)
    },

    getEntry(filters: ProductListFilters): ProductListEntry {
      const key = this.keyFor(filters)
      if (!this.entries[key]) this.entries[key] = emptyEntry()
      return this.entries[key]
    },

    isFresh(entry: ProductListEntry): boolean {
      if (!entry.fetchedAt || !entry.data) return false
      return Date.now() - entry.fetchedAt < this.ttlMs
    },

    /**
     * Ambil list produk. Jika entry masih fresh (dalam TTL), kembalikan dari store
     * tanpa request baru. Jika tidak, fetch ke API.
     */
    async fetchList(filters: ProductListFilters, opts: { force?: boolean } = {}): Promise<PaginatedResponse<Product>> {
      const key = this.keyFor(filters)
      if (!this.entries[key]) this.entries[key] = emptyEntry()
      const entry = this.entries[key]

      if (!opts.force && this.isFresh(entry) && entry.data) {
        return entry.data
      }

      // Dedupe: jika request untuk key yang sama sedang jalan, pakai ulang promise-nya.
      const existing = this.inFlight[key]
      if (existing) return existing

      const { apiFetch } = useApi()
      entry.loading = true
      entry.error = null

      const query: Record<string, any> = {
        page: filters.page,
        per_page: filters.per_page,
      }
      if (filters.category_id) query.category_id = filters.category_id
      if (filters.warehouse_id) query.warehouse_id = filters.warehouse_id
      const search = filters.search?.trim()
      if (search) query.search = search

      const promise = apiFetch<PaginatedResponse<Product>>('/api/products', { query })
        .then((data) => {
          entry.data = data
          entry.fetchedAt = Date.now() // waktu data diambil, bukan waktu render
          entry.error = null
          return data
        })
        .catch((err) => {
          entry.error = getApiErrorMessage(err, 'Gagal memuat daftar produk.')
          // Jangan hapus data lama yang masih ada; biarkan UI tampilkan data lama + peringatan.
          throw err
        })
        .finally(() => {
          entry.loading = false
          delete this.inFlight[key]
        })

      this.inFlight[key] = promise
      return promise
    },

    /**
     * Invalidasi entri cache.
     * - warehouseIds diberikan: hapus entry yang relevan (filter gudang sama ATAU tanpa filter gudang/"semua").
     *   Alasan: movement di gudang X mempengaruhi tampilan "gudang X" dan tampilan "semua gudang".
     * - tanpa argumen: hapus semua entry (dipakai saat logout/ganti user).
     */
    invalidate(warehouseIds?: number[]) {
      if (!warehouseIds || warehouseIds.length === 0) {
        this.entries = {}
        this.inFlight = {}
        return
      }

      const affected = new Set(warehouseIds.map(Number))
      for (const key of Object.keys(this.entries)) {
        const parsed = parseProductListKey(key)
        const wid = parsed.warehouse_id != null ? Number(parsed.warehouse_id) : null
        // Entry tanpa filter gudang = agregat semua gudang -> ikut terdampak.
        if (wid === null || affected.has(wid)) {
          delete this.entries[key]
          delete this.inFlight[key]
        }
      }
    },

    /** Reset total (dipakai auth store saat logout/ganti user). */
    $reset() {
      this.entries = {}
      this.inFlight = {}
    },
  },
})
