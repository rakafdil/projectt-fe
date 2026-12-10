<template>
  <div class="flex flex-col gap-5">
    <!-- Header -->
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-slate-900">Daftar Produk &amp; Stok</h1>
        <p class="mt-0.5 text-sm text-slate-500">
          Pantau ketersediaan stok per gudang dalam cakupan akses Anda.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <div
          class="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm"
          data-testid="last-updated"
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="
              list.currentEntry.loading
                ? 'animate-pulse bg-amber-500'
                : list.currentEntry.fetchedAt
                  ? 'bg-emerald-500'
                  : 'bg-slate-300'
            "
          />
          <template v-if="list.currentEntry.fetchedAt">
            Diperbarui {{ list.formatTime(list.currentEntry.fetchedAt) }} ({{ list.timeAgo(list.currentEntry.fetchedAt) }})
          </template>
          <template v-else>Belum pernah dimuat</template>
        </div>

        <button
          class="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          type="button"
          :disabled="list.currentEntry.loading"
          @click="list.refreshList"
        >
          <svg
            class="h-3.5 w-3.5"
            :class="{ 'animate-spin': list.currentEntry.loading }"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          <span>{{ list.currentEntry.loading ? 'Memuat...' : 'Refresh' }}</span>
        </button>
      </div>
    </header>

    <ProductFilters :list="list" />

    <!-- Movement Form -->
    <section
      v-if="list.auth.canRecordMovement"
      class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <MovementForm
        :products="list.products"
        :warehouses="list.auth.warehouses"
        :can-transfer="list.auth.canTransfer"
        :can-adjust="list.auth.canAdjust"
        @submitted="list.onMovementSubmitted"
      />
    </section>

    <ProductTable :list="list" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'auth',
})

const list = useProductListPage()
</script>
