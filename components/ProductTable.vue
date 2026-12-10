<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div
      v-if="list.currentEntry.error"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <div>
        <strong>Gagal memuat data.</strong> {{ list.currentEntry.error }}
        <span v-if="list.currentEntry.data" class="text-rose-700/80">
          (menampilkan data terakhir yang tersimpan)
        </span>
      </div>
      <button
        class="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
        type="button"
        @click="list.refreshList"
      >
        Coba lagi
      </button>
    </div>

    <div
      v-if="list.currentEntry.loading && !list.currentEntry.data"
      class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center text-sm text-slate-500"
    >
      <div class="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
      <p>Memuat data produk...</p>
    </div>

    <div
      v-else-if="!list.currentEntry.loading && list.products.length === 0 && !list.currentEntry.error"
      class="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center"
    >
      <p class="text-base font-semibold text-slate-900">Tidak ada produk yang cocok</p>
      <p class="text-sm text-slate-500">
        Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.
      </p>
      <button
        v-if="list.hasActiveFilters"
        class="mt-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        type="button"
        @click="list.resetFilters"
      >
        Reset Filter
      </button>
    </div>

    <div
      v-else-if="list.currentEntry.data"
      class="overflow-x-auto transition-opacity"
      :class="{ 'opacity-60': list.currentEntry.loading }"
    >
      <table class="w-full border-collapse text-left text-sm">
        <thead>
          <tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <th class="px-4 py-3">SKU</th>
            <th class="px-4 py-3">Nama Produk</th>
            <th class="px-4 py-3">Kategori</th>
            <th class="px-4 py-3">Stok per Gudang (Scope)</th>
            <th class="px-4 py-3 text-right">Reorder</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr
            v-for="p in list.products"
            :key="p.id"
            class="transition-colors hover:bg-slate-50/70"
          >
            <td class="whitespace-nowrap px-4 py-3">
              <span class="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                {{ p.sku }}
              </span>
            </td>
            <td class="px-4 py-3 font-medium text-slate-900">{{ p.name }}</td>
            <td class="whitespace-nowrap px-4 py-3">
              <span class="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                {{ list.categoryName(p.category_id) }}
              </span>
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="s in p.stocks"
                  :key="s.id"
                  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs"
                  :class="
                    s.quantity < p.reorder_level
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  "
                  :title="`${list.warehouseLabel(s.warehouse_id)} — Stok: ${s.quantity} (Reorder: ${p.reorder_level})`"
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="s.quantity < p.reorder_level ? 'bg-rose-500' : 'bg-emerald-500'"
                  />
                  <span class="font-mono font-medium">{{ list.warehouseCode(s.warehouse_id) }}</span>
                  <strong>{{ s.quantity }}</strong>
                </span>
                <span v-if="!p.stocks || p.stocks.length === 0" class="text-slate-400">-</span>
              </div>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-right">
              <span class="font-mono text-xs font-semibold text-slate-600">{{ p.reorder_level }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="list.currentEntry.data"
      class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-600"
    >
      <div>
        Halaman <strong class="text-slate-900">{{ list.currentEntry.data.current_page }}</strong> dari
        <strong class="text-slate-900">{{ list.currentEntry.data.last_page }}</strong>
        &middot; Total <strong class="text-slate-900">{{ list.currentEntry.data.total }}</strong> produk
      </div>
      <div class="flex items-center gap-2">
        <button
          class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          :disabled="list.appliedFilters.page <= 1 || list.currentEntry.loading"
          @click="list.goPage(list.appliedFilters.page - 1)"
        >
          &larr; Sebelumnya
        </button>
        <button
          class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          :disabled="list.appliedFilters.page >= (list.currentEntry.data?.last_page ?? 1) || list.currentEntry.loading"
          @click="list.goPage(list.appliedFilters.page + 1)"
        >
          Berikutnya &rarr;
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ProductListPageState } from '~/composables/useProductListPage'

defineProps<{ list: ProductListPageState }>()
</script>
