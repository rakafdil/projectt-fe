<template>
  <div class="flex flex-col gap-5">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-slate-900">Riwayat Movement</h1>
      <p class="mt-0.5 text-sm text-slate-500">
        Riwayat per produk, hanya untuk gudang dalam cakupan akses Anda. Data audit dimuat langsung dari server.
      </p>
    </header>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <form class="grid grid-cols-1 gap-3 md:grid-cols-[minmax(220px,1.5fr)_minmax(200px,1fr)_120px_auto] md:items-end" @submit.prevent="searchProducts">
        <div class="flex flex-col gap-1.5">
          <label for="movement-product-search" class="text-xs font-semibold text-slate-700">
            Cari produk (SKU / nama)
          </label>
          <input
            id="movement-product-search"
            v-model="searchText"
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            type="search"
            placeholder="Contoh: PRD-000001"
          />
        </div>
        <SearchableSelect
          v-model="warehouseId"
          label="Gudang"
          :options="warehouseOptions"
          :empty-value="null"
          all-option-label="Semua gudang (dalam scope)"
          search-placeholder="Cari kode atau nama gudang..."
          empty-text="Gudang tidak ditemukan."
          clear-label="Hapus pilihan gudang"
          @update:model-value="onWarehouseChange"
        />
        <div class="flex flex-col gap-1.5">
          <label for="movement-per-page" class="text-xs font-semibold text-slate-700">Per page</label>
          <select
            id="movement-per-page"
            v-model.number="perPage"
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            @change="onPerPageChange"
          >
            <option :value="10">10</option>
            <option :value="15">15</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </div>
        <button
          type="submit"
          class="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="loadingProducts"
        >
          {{ loadingProducts ? 'Mencari...' : 'Cari produk' }}
        </button>
      </form>

      <div v-if="productsError" role="alert" class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
        {{ productsError }}
      </div>
      <div v-if="loadingProducts && products.length === 0" class="mt-4 text-sm text-slate-500">
        Mencari produk...
      </div>
      <div v-else-if="searched && products.length === 0 && !productsError" class="mt-4 text-sm text-slate-500">
        Tidak ada produk yang cocok dengan pencarian.
      </div>
      <div v-if="products.length" class="mt-4 flex flex-wrap gap-2">
        <button
          v-for="product in products"
          :key="product.id"
          type="button"
          class="rounded-xl border px-3 py-2 text-left transition"
          :class="selectedProductId === product.id ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-200' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'"
          :aria-pressed="selectedProductId === product.id"
          @click="selectProduct(product)"
        >
          <span class="block font-mono text-xs font-semibold text-slate-700">{{ product.sku }}</span>
          <span class="mt-0.5 block text-sm text-slate-900">{{ product.name }}</span>
        </button>
      </div>
    </section>

    <div
      v-if="historyError"
      role="alert"
      class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      {{ historyError }}
    </div>

    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div v-if="!selectedProductId" class="px-5 py-12 text-center">
        <p class="text-sm font-semibold text-slate-800">Pilih produk untuk melihat riwayatnya.</p>
        <p class="mt-1 text-xs text-slate-500">Cari berdasarkan SKU atau nama produk di atas.</p>
      </div>
      <div v-else-if="loadingHistory && !history" class="px-5 py-12 text-center text-sm text-slate-500">
        Memuat riwayat movement...
      </div>
      <div v-else-if="!history && !historyError" class="px-5 py-12 text-center text-sm text-slate-500">
        Memuat riwayat movement...
      </div>
      <div v-else-if="history?.data.length === 0" class="px-5 py-12 text-center text-sm text-slate-500">
        Belum ada movement untuk produk ini di gudang yang dipilih.
      </div>
      <template v-else-if="history">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <div>
            <h2 class="text-sm font-bold text-slate-900">
              {{ selectedProduct?.name ?? `Produk #${selectedProductId}` }}
            </h2>
            <p v-if="selectedProduct" class="font-mono text-xs text-slate-500">{{ selectedProduct.sku }}</p>
          </div>
          <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {{ history.total }} movement
          </span>
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="loadingHistory"
            @click="loadHistory"
          >
            {{ loadingHistory ? 'Memuat...' : 'Refresh riwayat' }}
          </button>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] text-left text-sm">
            <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-5 py-3">Waktu</th>
                <th class="px-5 py-3">Tipe</th>
                <th class="px-5 py-3">Gudang</th>
                <th class="px-5 py-3 text-right">Kuantitas</th>
                <th class="px-5 py-3">Catatan</th>
                <th class="px-5 py-3">Dibuat oleh</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="movement in history.data" :key="movement.id" class="hover:bg-slate-50/70">
                <td class="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                  {{ formatDate(movement.created_at) }}
                </td>
                <td class="px-5 py-3.5">
                  <span class="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {{ movementTypeLabel(movement.type) }}
                  </span>
                </td>
                <td class="px-5 py-3.5">
                  <div class="font-mono text-xs font-semibold text-slate-700">
                    {{ movement.warehouse?.code ?? `WH-${movement.warehouse_id}` }}
                  </div>
                  <div class="mt-0.5 text-xs text-slate-500">{{ movement.warehouse?.name ?? 'Gudang' }}</div>
                </td>
                <td class="px-5 py-3.5 text-right font-mono font-semibold" :class="movement.quantity < 0 ? 'text-rose-700' : 'text-emerald-700'">
                  {{ movement.quantity > 0 ? '+' : '' }}{{ movement.quantity }}
                </td>
                <td class="max-w-xs px-5 py-3.5 text-xs text-slate-600">{{ movement.note || '—' }}</td>
                <td class="px-5 py-3.5">
                  <div class="text-xs font-medium text-slate-800">{{ movement.creator?.name ?? '—' }}</div>
                  <div v-if="movement.creator" class="mt-0.5 text-[10px] uppercase text-slate-400">
                    {{ movement.creator.role }}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <p class="text-xs text-slate-500">
            Halaman {{ history.current_page }} dari {{ history.last_page }}
          </p>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="loadingHistory || history.current_page <= 1"
              @click="goToPage(history.current_page - 1)"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="loadingHistory || history.current_page >= history.last_page"
              @click="goToPage(history.current_page + 1)"
            >
              Berikutnya
            </button>
          </div>
        </footer>
      </template>
      <div v-else class="px-5 py-12 text-center text-sm text-slate-500">
        Gagal memuat riwayat. Ubah filter atau pilih produk kembali untuk mencoba lagi.
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { PaginatedResponse, Product, StockMovement, Warehouse } from '~/types/api'
import { getApiErrorMessage } from '~/utils/apiError'

definePageMeta({
  middleware: ['auth', 'role'],
  roles: ['auditor', 'manager'],
})

const auth = useAuthStore()
const { apiFetch } = useApi()
const route = useRoute()
const router = useRouter()
const pageSizes = [10, 15, 25, 50]

function positiveInteger(value: unknown, fallback: number): number {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return fallback
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) ? parsed : fallback
}

function queryString(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : ''
}

const searchText = ref(queryString(route.query.search))
const searchApplied = ref(searchText.value.trim())
const warehouseId = ref<number | null>(
  route.query.warehouse_id ? positiveInteger(route.query.warehouse_id, 0) || null : null,
)
const selectedProductId = ref<number | null>(
  route.query.product_id ? positiveInteger(route.query.product_id, 0) || null : null,
)
const page = ref(positiveInteger(route.query.page, 1))
const initialPageSize = positiveInteger(route.query.per_page, 15)
const perPage = ref(pageSizes.includes(initialPageSize) ? initialPageSize : 15)
const products = ref<Product[]>([])
const history = ref<PaginatedResponse<StockMovement> | null>(null)
const searched = ref(false)
const loadingProducts = ref(false)
const loadingHistory = ref(false)
const productsError = ref<string | null>(null)
const historyError = ref<string | null>(null)
let productsRequestId = 0
let historyRequestId = 0

const warehouseOptions = computed(() =>
  auth.warehouses.map((warehouse: Warehouse) => ({
    id: warehouse.id,
    label: warehouse.name,
    badge: warehouse.code,
  })),
)
const selectedProduct = computed(() =>
  products.value.find((product) => product.id === selectedProductId.value) ?? null,
)

async function loadProducts() {
  const currentRequestId = ++productsRequestId
  const search = searchApplied.value.trim()
  searched.value = Boolean(search)
  productsError.value = null
  products.value = []
  if (!search) {
    loadingProducts.value = false
    return
  }

  loadingProducts.value = true
  const query: Record<string, string | number> = { search, page: 1, per_page: 10 }
  if (warehouseId.value !== null) query.warehouse_id = warehouseId.value
  try {
    const response = await apiFetch<PaginatedResponse<Product>>('/api/products', { query })
    if (currentRequestId === productsRequestId) products.value = response.data
  } catch (err) {
    if (currentRequestId === productsRequestId) {
      productsError.value = getApiErrorMessage(err, 'Gagal mencari produk.')
    }
  } finally {
    if (currentRequestId === productsRequestId) loadingProducts.value = false
  }
}

async function loadHistory() {
  const currentRequestId = ++historyRequestId
  if (selectedProductId.value === null) {
    history.value = null
    historyError.value = null
    loadingHistory.value = false
    return
  }

  history.value = null
  loadingHistory.value = true
  historyError.value = null
  const query: Record<string, number> = { page: page.value, per_page: perPage.value }
  if (warehouseId.value !== null) query.warehouse_id = warehouseId.value
  try {
    const response = await apiFetch<PaginatedResponse<StockMovement>>(
      `/api/products/${selectedProductId.value}/movements`,
      { query },
    )
    if (currentRequestId === historyRequestId) history.value = response
  } catch (err) {
    if (currentRequestId === historyRequestId) {
      historyError.value = getApiErrorMessage(err, 'Gagal memuat riwayat movement.')
    }
  } finally {
    if (currentRequestId === historyRequestId) loadingHistory.value = false
  }
}

function queryForCurrentFilters() {
  const query = { ...route.query }
  if (searchApplied.value) query.search = searchApplied.value
  else delete query.search
  if (warehouseId.value === null) delete query.warehouse_id
  else query.warehouse_id = String(warehouseId.value)
  if (selectedProductId.value === null) delete query.product_id
  else query.product_id = String(selectedProductId.value)
  query.page = String(page.value)
  query.per_page = String(perPage.value)
  return query
}

async function syncQuery() {
  await router.replace({ query: queryForCurrentFilters() })
}

async function searchProducts() {
  searchApplied.value = searchText.value.trim()
  selectedProductId.value = null
  page.value = 1
  history.value = null
  await syncQuery()
  await loadProducts()
}

async function selectProduct(product: Product) {
  selectedProductId.value = product.id
  page.value = 1
  await syncQuery()
  await loadHistory()
}

async function onWarehouseChange(value: number | string | null) {
  warehouseId.value = value === null ? null : Number(value)
  page.value = 1
  await syncQuery()
  await Promise.all([loadProducts(), loadHistory()])
}

async function onPerPageChange() {
  page.value = 1
  await syncQuery()
  await loadHistory()
}

async function goToPage(nextPage: number) {
  page.value = nextPage
  await syncQuery()
  await loadHistory()
}

function movementTypeLabel(type: StockMovement['type']): string {
  return {
    in: 'Masuk',
    out: 'Keluar',
    transfer: 'Transfer',
    adjust: 'Penyesuaian',
  }[type]
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

function readRouteFilters() {
  const nextSearch = queryString(route.query.search).trim()
  const nextWarehouse = route.query.warehouse_id
    ? positiveInteger(route.query.warehouse_id, 0) || null
    : null
  const nextProduct = route.query.product_id
    ? positiveInteger(route.query.product_id, 0) || null
    : null
  const nextPage = positiveInteger(route.query.page, 1)
  const rawPageSize = positiveInteger(route.query.per_page, 15)
  const nextPerPage = pageSizes.includes(rawPageSize) ? rawPageSize : 15
  if (
    nextSearch === searchApplied.value
    && nextWarehouse === warehouseId.value
    && nextProduct === selectedProductId.value
    && nextPage === page.value
    && nextPerPage === perPage.value
  ) return

  searchText.value = nextSearch
  searchApplied.value = nextSearch
  warehouseId.value = nextWarehouse
  selectedProductId.value = nextProduct
  page.value = nextPage
  perPage.value = nextPerPage
  void Promise.all([loadProducts(), loadHistory()])
}

onMounted(async () => {
  await router.replace({ query: queryForCurrentFilters() })
  await Promise.all([loadProducts(), loadHistory()])
})

watch(() => route.query, readRouteFilters)
</script>
