<template>
  <div class="page">
    <!-- Header -->
    <header class="page-head">
      <div class="head-title">
        <h1>Daftar Produk &amp; Stok</h1>
        <p class="muted">Pantau ketersediaan stok per gudang dalam cakupan akses Anda.</p>
      </div>

      <div class="head-actions">
        <div class="status-badge" data-testid="last-updated">
          <span class="status-dot" :class="{ active: Boolean(list.currentEntry.fetchedAt), loading: list.currentEntry.loading }" />
          <template v-if="list.currentEntry.fetchedAt">
            Diperbarui {{ list.formatTime(list.currentEntry.fetchedAt) }} ({{ list.timeAgo(list.currentEntry.fetchedAt) }})
          </template>
          <template v-else>Belum pernah dimuat</template>
        </div>

        <button class="btn btn-secondary" type="button" :disabled="list.currentEntry.loading" @click="list.refreshList">
          <svg
            class="icon"
            :class="{ spin: list.currentEntry.loading }"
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
    <section v-if="list.auth.canRecordMovement" class="panel">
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

<style src="~/assets/css/product-list.css"></style>

