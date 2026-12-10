<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1>Daftar Produk & Stok</h1>
        <p class="muted">Stok per gudang (hanya gudang dalam scope Anda).</p>
      </div>
      <div class="head-actions">
        <span class="muted" data-testid="last-updated">
          <template v-if="currentEntry.fetchedAt">
            Last updated: {{ formatTime(currentEntry.fetchedAt) }} ({{ timeAgo(currentEntry.fetchedAt) }})
          </template>
          <template v-else>Belum pernah dimuat</template>
        </span>
        <button class="btn" type="button" :disabled="currentEntry.loading" @click="refreshList">
          {{ currentEntry.loading ? 'Memuat...' : 'Refresh' }}
        </button>
      </div>
    </div>

    <section class="panel filters">
      <label class="field">
        <span>Cari (nama/SKU)</span>
        <input v-model="filters.search" type="text" placeholder="contoh: PRD-000001" @keyup.enter="applyFilters" />
      </label>

      <label class="field">
        <span>Kategori</span>
        <select v-model="filters.category_id">
          <option :value="null">Semua kategori</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>

      <label class="field">
        <span>Gudang</span>
        <select v-model="filters.warehouse_id">
          <option :value="null">Semua gudang (dalam scope)</option>
          <option v-for="w in auth.warehouses" :key="w.id" :value="w.id">
            {{ w.code }} - {{ w.name }}
          </option>
        </select>
      </label>

      <label class="field small">
        <span>Per page</span>
        <select v-model.number="filters.per_page">
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </label>

      <div class="field actions">
        <span>&nbsp;</span>
        <button class="btn primary" type="button" @click="applyFilters">Terapkan</button>
      </div>
    </section>


    <section v-if="auth.canRecordMovement" class="panel">
      <MovementForm
        :products="products"
        :warehouses="auth.warehouses"
        :can-transfer="auth.canTransfer"
        :can-adjust="auth.canAdjust"
        @submitted="onMovementSubmitted"
      />
    </section>

    <section class="panel">
      <div v-if="currentEntry.error" class="alert error">
        <div>
          <strong>Gagal memuat data.</strong> {{ currentEntry.error }}
          <span v-if="currentEntry.data" class="muted">(menampilkan data terakhir yang tersimpan)</span>
        </div>
        <button class="btn" type="button" @click="refreshList">Coba lagi</button>
      </div>

      <div v-if="currentEntry.loading && !currentEntry.data" class="state">Memuat data produk...</div>

      <div v-else-if="!currentEntry.loading && products.length === 0 && !currentEntry.error" class="state">
        Tidak ada produk untuk filter ini.
      </div>

      <div v-else-if="currentEntry.data" class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Nama</th>
              <th>Kategori</th>
              <th>Stok per gudang (scope)</th>
              <th>Reorder</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in products" :key="p.id">
              <td class="mono">{{ p.sku }}</td>
              <td>{{ p.name }}</td>
              <td>{{ categoryName(p.category_id) }}</td>
              <td>
                <div class="stock-pills">
                  <span
                    v-for="s in p.stocks"
                    :key="s.id"
                    class="pill"
                    :class="{ low: s.quantity < p.reorder_level }"
                    :title="warehouseLabel(s.warehouse_id)"
                  >
                    {{ warehouseCode(s.warehouse_id) }}: <strong>{{ s.quantity }}</strong>
                  </span>
                  <span v-if="!p.stocks || p.stocks.length === 0" class="muted">-</span>
                </div>
              </td>
              <td>{{ p.reorder_level }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="currentEntry.data" class="pagination">
        <div class="muted">
          Halaman {{ currentEntry.data.current_page }} / {{ currentEntry.data.last_page }}
          (total {{ currentEntry.data.total }} produk)
        </div>
        <div class="pager-buttons">
          <button class="btn" type="button" :disabled="filters.page <= 1 || currentEntry.loading" @click="goPage(filters.page - 1)">
            Sebelumnya
          </button>
          <button class="btn" type="button" :disabled="filters.page >= (currentEntry.data?.last_page ?? 1) || currentEntry.loading" @click="goPage(filters.page + 1)">
            Berikutnya
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Category, Product, ProductListFilters } from '~/types/api'
import { getApiErrorMessage } from '~/utils/apiError'
import { buildProductListQuery, parseProductListQuery } from '~/utils/productListQuery'

definePageMeta({
  middleware: 'auth',
})

const auth = useAuthStore()
const listStore = useProductListStore()
const { apiFetch } = useApi()
const route = useRoute()
const router = useRouter()

const categories = ref<Category[]>([])

const filters = reactive<ProductListFilters>(parseProductListQuery(route.query))

const currentEntry = computed(() => listStore.getEntry(filters))
const products = computed<Product[]>(() => currentEntry.value.data?.data ?? [])

function warehouseCode(id: number): string {
  return auth.warehouses.find((w) => w.id === id)?.code ?? `WH-${id}`
}
function warehouseLabel(id: number): string {
  const w = auth.warehouses.find((x) => x.id === id)
  return w ? `${w.code} - ${w.name}` : `Gudang ${id}`
}
function categoryName(id: number): string {
  return categories.value.find((c) => c.id === id)?.name ?? `#${id}`
}

function formatTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
function timeAgo(epochMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000))
  if (diffSec < 60) return `${diffSec} detik lalu`
  const min = Math.floor(diffSec / 60)
  if (min < 60) return `${min} menit lalu`
  const hr = Math.floor(min / 60)
  return `${hr} jam lalu`
}

async function loadCategories() {
  try {
    const res = await apiFetch<{ data: Category[] }>('/api/categories')
    categories.value = res.data
  } catch {
    // Kategori gagal dimuat tidak memblokir list produk.
    categories.value = []
  }
}

async function loadList(force = false) {
  try {
    await listStore.fetchList({ ...filters }, { force })
  } catch {
    // Error sudah disimpan di entry store; UI menampilkan dari entry.error.
  }
}

function applyFilters() {
  filters.page = 1
  filters.search = filters.search?.trim() ?? ''
  void syncQueryAndLoad()
}

function refreshList() {
  void loadList(true) // paksa fetch (lewati TTL)
}

function goPage(page: number) {
  filters.page = page
  void syncQueryAndLoad()
}

async function syncQueryAndLoad() {
  await router.replace({ query: buildProductListQuery(filters, route.query) })
  await loadList(false)
}

function sameFilters(left: ProductListFilters, right: ProductListFilters): boolean {
  return left.category_id === right.category_id
    && left.warehouse_id === right.warehouse_id
    && left.search === right.search
    && left.page === right.page
    && left.per_page === right.per_page
}

async function onMovementSubmitted(affectedWarehouseIds: number[]) {
  // Setelah movement sukses: invalidasi entri yang terdampak lalu refetch list yang sedang tampil.
  // "Terdampak" = entry untuk gudang tersebut atau entry "semua gudang" (tanpa filter gudang),
  // karena stok di gudang itu juga tampil di tampilan gabungan.
  listStore.invalidate(affectedWarehouseIds)
  await loadList(true)
}

onMounted(async () => {
  await loadCategories()
  await router.replace({ query: buildProductListQuery(filters, route.query) })
  await loadList(false)
})

watch(
  () => route.query,
  (query) => {
    const nextFilters = parseProductListQuery(query)
    if (sameFilters(filters, nextFilters)) return

    Object.assign(filters, nextFilters)
    void loadList(false)
  },
)
</script>

<style scoped>
.page { display: grid; gap: 16px; }
.page-head { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
h1 { margin: 0 0 4px; font-size: 28px; }
.muted { color: #6b7280; font-size: 14px; }
.head-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; }
.filters { display: flex; gap: 12px; flex-wrap: wrap; align-items: end; }
.field { display: grid; gap: 4px; font-size: 14px; min-width: 180px; }
.field.small { min-width: 100px; width: 110px; }
.field.actions { min-width: 120px; }
input, select { border: 1px solid #d1d5db; border-radius: 8px; padding: 9px 10px; font-size: 14px; background: #fff; }
.btn { border: 1px solid #d1d5db; background: #fff; padding: 9px 12px; border-radius: 8px; cursor: pointer; }
.btn:hover { background: #f9fafb; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.btn.primary { background: #4f46e5; color: #fff; border-color: #4f46e5; }
.alert { padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.alert.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
.state { padding: 28px 8px; text-align: center; color: #6b7280; }
.table-wrap { overflow-x: auto; }
.table { width: 100%; border-collapse: collapse; font-size: 14px; }
.table th, .table td { border-bottom: 1px solid #e5e7eb; padding: 10px 8px; text-align: left; vertical-align: top; }
.table th { background: #f9fafb; font-weight: 600; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.stock-pills { display: flex; gap: 6px; flex-wrap: wrap; }
.pill { background: #f3f4f6; border: 1px solid #e5e7eb; border-radius: 999px; padding: 2px 8px; font-size: 12px; white-space: nowrap; }
.pill.low { background: #fff7ed; border-color: #fdba74; color: #9a3412; }
.pagination { margin-top: 14px; display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
.pager-buttons { display: flex; gap: 8px; }
</style>
