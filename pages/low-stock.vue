<template>
  <div class="flex flex-col gap-5">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Stok Rendah</h1>
        <p class="mt-0.5 text-sm text-slate-500">
          Produk dengan stok di bawah reorder level pada gudang dalam cakupan Anda.
        </p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="loading"
        @click="loadLowStock"
      >
        <span>{{ loading ? 'Memuat...' : 'Refresh data' }}</span>
      </button>
    </header>

    <section class="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(220px,1fr)_120px_auto] sm:items-end sm:p-5">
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
        <label class="text-xs font-semibold text-slate-700" for="low-stock-per-page">Per page</label>
        <select
          id="low-stock-per-page"
          v-model.number="perPage"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          @change="onPerPageChange"
        >
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </div>
      <p class="text-xs text-slate-500 sm:pb-2">
        Data dimuat langsung dari server setiap halaman dibuka atau di-refresh.
      </p>
    </section>

    <div
      v-if="error"
      role="alert"
      class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      {{ error }}
      <span v-if="data"> Data sebelumnya tetap ditampilkan.</span>
    </div>

    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div v-if="loading && !data" class="px-5 py-12 text-center text-sm text-slate-500">
        Memuat data stok rendah...
      </div>
      <div v-else-if="!data && !error" class="px-5 py-12 text-center text-sm text-slate-500">
        Memuat data stok rendah...
      </div>
      <div v-else-if="data?.data.length === 0" class="px-5 py-12 text-center">
        <p class="text-sm font-semibold text-slate-800">Tidak ada stok di bawah reorder level.</p>
        <p class="mt-1 text-xs text-slate-500">Coba pilih gudang lain dalam scope Anda.</p>
      </div>
      <template v-else-if="data">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th class="px-5 py-3">Produk</th>
                <th class="px-5 py-3">Gudang</th>
                <th class="px-5 py-3 text-right">Stok</th>
                <th class="px-5 py-3 text-right">Reorder level</th>
                <th class="px-5 py-3 text-right">Kekurangan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="item in data.data" :key="item.id" class="hover:bg-slate-50/70">
                <td class="px-5 py-3.5">
                  <div class="font-mono text-xs font-semibold text-slate-700">{{ item.sku }}</div>
                  <div class="mt-0.5 font-medium text-slate-900">{{ item.product_name }}</div>
                </td>
                <td class="px-5 py-3.5">
                  <div class="font-mono text-xs font-semibold text-slate-700">{{ item.warehouse_code }}</div>
                  <div class="mt-0.5 text-xs text-slate-500">{{ item.warehouse_name }}</div>
                </td>
                <td class="px-5 py-3.5 text-right font-semibold text-rose-700">
                  {{ formatQuantity(item.quantity) }} {{ item.unit }}
                </td>
                <td class="px-5 py-3.5 text-right text-slate-700">
                  {{ formatQuantity(item.reorder_level) }} {{ item.unit }}
                </td>
                <td class="px-5 py-3.5 text-right font-semibold text-rose-700">
                  {{ formatQuantity(item.reorder_level - item.quantity) }} {{ item.unit }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <p class="text-xs text-slate-500">
            {{ data.total }} hasil · Halaman {{ data.current_page }} dari {{ data.last_page }}
          </p>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="loading || data.current_page <= 1"
              @click="goToPage(data.current_page - 1)"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="loading || data.current_page >= data.last_page"
              @click="goToPage(data.current_page + 1)"
            >
              Berikutnya
            </button>
          </div>
        </footer>
      </template>
      <div v-else class="px-5 py-12 text-center text-sm text-slate-500">
        Gagal memuat data. Gunakan Refresh data untuk mencoba lagi.
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { LowStockItem, PaginatedResponse, Warehouse } from '~/types/api'
import { getApiErrorMessage } from '~/utils/apiError'

definePageMeta({
  middleware: ['auth', 'role'],
  roles: ['purchasing', 'manager'],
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

const warehouseId = ref<number | null>(
  route.query.warehouse_id ? positiveInteger(route.query.warehouse_id, 0) || null : null,
)
const page = ref(positiveInteger(route.query.page, 1))
const perPage = ref(pageSizes.includes(positiveInteger(route.query.per_page, 15))
  ? positiveInteger(route.query.per_page, 15)
  : 15)
const data = ref<PaginatedResponse<LowStockItem> | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
let requestId = 0

const warehouseOptions = computed(() =>
  auth.warehouses.map((warehouse: Warehouse) => ({
    id: warehouse.id,
    label: warehouse.name,
    badge: warehouse.code,
  })),
)

function formatQuantity(quantity: number): string {
  return quantity.toLocaleString('id-ID')
}

async function loadLowStock() {
  const currentRequestId = ++requestId
  loading.value = true
  error.value = null
  const query: Record<string, number> = {
    page: page.value,
    per_page: perPage.value,
  }
  if (warehouseId.value !== null) query.warehouse_id = warehouseId.value

  try {
    const response = await apiFetch<PaginatedResponse<LowStockItem>>('/api/stocks/low', { query })
    if (currentRequestId === requestId) data.value = response
  } catch (err) {
    if (currentRequestId === requestId) {
      error.value = getApiErrorMessage(err, 'Gagal memuat data stok rendah.')
    }
  } finally {
    if (currentRequestId === requestId) loading.value = false
  }
}

function queryForCurrentFilters() {
  const query = { ...route.query }
  if (warehouseId.value === null) delete query.warehouse_id
  else query.warehouse_id = String(warehouseId.value)
  query.page = String(page.value)
  query.per_page = String(perPage.value)
  return query
}

async function updateFiltersAndLoad() {
  await router.replace({ query: queryForCurrentFilters() })
  await loadLowStock()
}

function onWarehouseChange(value: number | string | null) {
  warehouseId.value = value === null ? null : Number(value)
  page.value = 1
  void updateFiltersAndLoad()
}

function onPerPageChange() {
  page.value = 1
  void updateFiltersAndLoad()
}

function goToPage(nextPage: number) {
  page.value = nextPage
  void updateFiltersAndLoad()
}

function readRouteFilters() {
  const nextWarehouse = route.query.warehouse_id
    ? positiveInteger(route.query.warehouse_id, 0) || null
    : null
  const nextPage = positiveInteger(route.query.page, 1)
  const nextPerPage = positiveInteger(route.query.per_page, 15)
  const normalizedPerPage = pageSizes.includes(nextPerPage) ? nextPerPage : 15
  if (nextWarehouse === warehouseId.value && nextPage === page.value && normalizedPerPage === perPage.value) return
  warehouseId.value = nextWarehouse
  page.value = nextPage
  perPage.value = normalizedPerPage
  void loadLowStock()
}

onMounted(async () => {
  await router.replace({ query: queryForCurrentFilters() })
  await loadLowStock()
})

watch(() => route.query, readRouteFilters)
</script>
