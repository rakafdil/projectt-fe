<template>
    <!-- Product & Stock Table -->
    <section class="panel table-panel">
      <div v-if="list.currentEntry.error" class="alert error">
        <div>
          <strong>Gagal memuat data.</strong> {{ list.currentEntry.error }}
          <span v-if="list.currentEntry.data" class="muted">(menampilkan data terakhir yang tersimpan)</span>
        </div>
        <button class="btn btn-secondary" type="button" @click="list.refreshList">Coba lagi</button>
      </div>

      <div v-if="list.currentEntry.loading && !list.currentEntry.data" class="state">
        <div class="spinner"></div>
        <p>Memuat data produk...</p>
      </div>

      <div v-else-if="!list.currentEntry.loading && list.products.length === 0 && !list.currentEntry.error" class="state">
        <p class="state-title">Tidak ada produk yang cocok</p>
        <p class="muted">Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.</p>
        <button v-if="list.hasActiveFilters" class="btn btn-secondary mt-sm" type="button" @click="list.resetFilters">
          Reset Filter
        </button>
      </div>

      <div v-else-if="list.currentEntry.data" class="table-wrap" :class="{ 'table-dimmed': list.currentEntry.loading }">
        <table class="table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Nama Produk</th>
              <th>Kategori</th>
              <th>Stok per Gudang (Scope)</th>
              <th class="text-right">Reorder</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in list.products" :key="p.id">
              <td>
                <span class="sku-badge">{{ p.sku }}</span>
              </td>
              <td class="product-name">{{ p.name }}</td>
              <td>
                <span class="category-tag">{{ list.categoryName(p.category_id) }}</span>
              </td>
              <td>
                <div class="stock-pills">
                  <span
                    v-for="s in p.stocks"
                    :key="s.id"
                    class="pill"
                    :class="s.quantity < p.reorder_level ? 'low' : 'ok'"
                    :title="`${list.warehouseLabel(s.warehouse_id)} — Stok: ${s.quantity} (Reorder: ${p.reorder_level})`"
                  >
                    <span class="pill-dot" />
                    <span class="pill-code">{{ list.warehouseCode(s.warehouse_id) }}</span>
                    <strong>{{ s.quantity }}</strong>
                  </span>
                  <span v-if="!p.stocks || p.stocks.length === 0" class="muted">-</span>
                </div>
              </td>
              <td class="text-right">
                <span class="reorder-value">{{ p.reorder_level }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="list.currentEntry.data" class="pagination">
        <div class="muted">
          Halaman <strong>{{ list.currentEntry.data.current_page }}</strong> dari
          <strong>{{ list.currentEntry.data.last_page }}</strong>
          &middot; Total <strong>{{ list.currentEntry.data.total }}</strong> produk
        </div>
        <div class="pager-buttons">
          <button
            class="btn btn-secondary"
            type="button"
            :disabled="list.appliedFilters.page <= 1 || list.currentEntry.loading"
            @click="list.goPage(list.appliedFilters.page - 1)"
          >
            &larr; Sebelumnya
          </button>
          <button
            class="btn btn-secondary"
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


