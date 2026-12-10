<template>
  <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div class="mb-3.5 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-sm font-bold text-slate-900">
        <svg
          class="h-4 w-4 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
        <span>Filter Pencarian</span>
      </div>

      <span
        v-if="list.hasUnappliedChanges"
        class="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
      >
        Perubahan belum diterapkan
      </span>
    </div>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(190px,1fr)_minmax(210px,1.2fr)_110px_auto]">
      <!-- Search Input -->
      <div class="flex flex-col gap-1.5">
        <label class="text-xs font-semibold text-slate-700" for="product-search">
          Cari (Nama / SKU)
        </label>
        <div class="relative flex items-center">
          <svg
            class="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            id="product-search"
            v-model="list.draftFilters.search"
            class="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            :class="list.draftFilters.search ? 'pr-8' : 'pr-3'"
            type="text"
            placeholder="Contoh: PRD-000001 atau nama..."
            @keyup.enter="list.applyFilters"
          />
          <button
            v-if="list.draftFilters.search"
            type="button"
            class="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-base leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="Hapus teks pencarian"
            @click="list.draftFilters.search = ''"
          >
            &times;
          </button>
        </div>
      </div>

      <!-- Searchable Dropdown: Kategori -->
      <SearchableSelect
        v-model="list.draftFilters.category_id"
        label="Kategori"
        :options="categoryOptions"
        :empty-value="null"
        all-option-label="Semua kategori"
        search-placeholder="Cari kategori..."
        empty-text="Kategori tidak ditemukan."
        clear-label="Hapus pilihan kategori"
      />

      <!-- Searchable Dropdown: Gudang -->
      <SearchableSelect
        v-model="list.draftFilters.warehouse_id"
        label="Gudang"
        :options="warehouseOptions"
        :empty-value="null"
        all-option-label="Semua gudang (dalam scope)"
        search-placeholder="Cari kode atau nama gudang..."
        empty-text="Gudang tidak ditemukan."
        clear-label="Hapus pilihan gudang"
      />

      <!-- Per Page -->
      <div class="flex flex-col gap-1.5">
        <label class="text-xs font-semibold text-slate-700" for="per-page-select">
          Per page
        </label>
        <select
          id="per-page-select"
          v-model.number="list.draftFilters.per_page"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </div>

      <!-- Actions -->
      <div class="flex flex-col justify-end">
        <div class="flex items-center gap-2">
          <button
            class="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 xl:flex-none"
            :class="list.hasUnappliedChanges ? 'ring-2 ring-amber-400 ring-offset-1' : ''"
            type="button"
            @click="list.applyFilters"
          >
            Terapkan
          </button>
          <button
            v-if="list.hasActiveFilters || list.hasUnappliedChanges"
            class="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            type="button"
            title="Kembalikan semua filter ke awal"
            @click="list.resetFilters"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ProductListPageState } from '~/composables/useProductListPage'

const props = defineProps<{ list: ProductListPageState }>()

const categoryOptions = computed(() =>
  props.list.categories.map((c) => ({
    id: c.id,
    label: c.name,
  })),
)

const warehouseOptions = computed(() =>
  props.list.auth.warehouses.map((w) => ({
    id: w.id,
    label: w.name,
    badge: w.code,
  })),
)
</script>
