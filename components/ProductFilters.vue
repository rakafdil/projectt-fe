<template>
    <!-- Filter Panel -->
    <section class="panel filter-panel">
      <div class="filter-panel-head">
        <div class="filter-panel-title">
          <svg class="icon muted-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Filter Pencarian</span>
        </div>

        <span v-if="list.hasUnappliedChanges" class="pending-badge">
          Perubahan belum diterapkan
        </span>
      </div>

      <div class="filters-grid">
        <!-- Search Input -->
        <div class="field">
          <label class="field-label" for="product-search">Cari (Nama / SKU)</label>
          <div class="input-wrap">
            <svg class="icon input-icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              id="product-search"
              v-model="list.draftFilters.search"
              class="control control-with-left"
              :class="{ 'control-with-right': Boolean(list.draftFilters.search) }"
              type="text"
              placeholder="Contoh: PRD-000001 atau nama..."
              @keyup.enter="list.applyFilters"
            />
            <button
              v-if="list.draftFilters.search"
              type="button"
              class="clear-btn"
              title="Hapus teks pencarian"
              @click="list.draftFilters.search = ''"
            >
              &times;
            </button>
          </div>
        </div>

        <!-- Searchable Dropdown: Kategori -->
        <div ref="categoryDropdownRef" class="field dropdown-field">
          <label class="field-label">Kategori</label>
          <div class="combobox">
            <button
              type="button"
              class="control combobox-trigger"
              :class="{ open: list.openDropdown === 'category', 'has-value': list.draftFilters.category_id !== null }"
              :aria-expanded="list.openDropdown === 'category'"
              @click="list.toggleDropdown('category')"
              @keydown="list.onTriggerKeydown($event, 'category')"
            >
              <span class="combobox-value">{{ list.selectedCategoryLabel }}</span>
              <span class="combobox-icons">
                <span
                  v-if="list.draftFilters.category_id !== null"
                  role="button"
                  tabindex="-1"
                  class="clear-inline"
                  title="Hapus pilihan kategori"
                  @click.stop="list.selectCategory(null)"
                >
                  &times;
                </span>
                <svg class="icon chevron" :class="{ rotated: list.openDropdown === 'category' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </button>

            <div v-if="list.openDropdown === 'category'" class="combobox-menu">
              <div class="combobox-search-box">
                <svg class="icon search-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  ref="categorySearchInput"
                  v-model="list.categoryQuery"
                  type="text"
                  class="combobox-search-input"
                  placeholder="Cari kategori..."
                  @keydown="list.onMenuKeydown($event, 'category')"
                />
              </div>

              <ul class="combobox-list" role="listbox">
                <li
                  role="option"
                  :aria-selected="list.draftFilters.category_id === null"
                  class="combobox-option"
                  :class="{
                    selected: list.draftFilters.category_id === null,
                    highlighted: list.highlightedIndex === 0,
                  }"
                  @mouseenter="list.highlightedIndex = 0"
                  @click="list.selectCategory(null)"
                >
                  <span>Semua kategori</span>
                  <svg v-if="list.draftFilters.category_id === null" class="icon check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </li>

                <li
                  v-for="(c, idx) in list.filteredCategories"
                  :key="c.id"
                  role="option"
                  :aria-selected="list.draftFilters.category_id === c.id"
                  class="combobox-option"
                  :class="{
                    selected: list.draftFilters.category_id === c.id,
                    highlighted: list.highlightedIndex === idx + 1,
                  }"
                  @mouseenter="list.highlightedIndex = idx + 1"
                  @click="list.selectCategory(c.id)"
                >
                  <span>{{ c.name }}</span>
                  <svg v-if="list.draftFilters.category_id === c.id" class="icon check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </li>

                <li v-if="list.filteredCategories.length === 0" class="combobox-empty">
                  Kategori "{{ list.categoryQuery }}" tidak ditemukan
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Searchable Dropdown: Gudang -->
        <div ref="warehouseDropdownRef" class="field dropdown-field">
          <label class="field-label">Gudang</label>
          <div class="combobox">
            <button
              type="button"
              class="control combobox-trigger"
              :class="{ open: list.openDropdown === 'warehouse', 'has-value': list.draftFilters.warehouse_id !== null }"
              :aria-expanded="list.openDropdown === 'warehouse'"
              @click="list.toggleDropdown('warehouse')"
              @keydown="list.onTriggerKeydown($event, 'warehouse')"
            >
              <span class="combobox-value">{{ list.selectedWarehouseLabel }}</span>
              <span class="combobox-icons">
                <span
                  v-if="list.draftFilters.warehouse_id !== null"
                  role="button"
                  tabindex="-1"
                  class="clear-inline"
                  title="Hapus pilihan gudang"
                  @click.stop="list.selectWarehouse(null)"
                >
                  &times;
                </span>
                <svg class="icon chevron" :class="{ rotated: list.openDropdown === 'warehouse' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </span>
            </button>

            <div v-if="list.openDropdown === 'warehouse'" class="combobox-menu">
              <div class="combobox-search-box">
                <svg class="icon search-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  ref="warehouseSearchInput"
                  v-model="list.warehouseQuery"
                  type="text"
                  class="combobox-search-input"
                  placeholder="Cari kode atau nama gudang..."
                  @keydown="list.onMenuKeydown($event, 'warehouse')"
                />
              </div>

              <ul class="combobox-list" role="listbox">
                <li
                  role="option"
                  :aria-selected="list.draftFilters.warehouse_id === null"
                  class="combobox-option"
                  :class="{
                    selected: list.draftFilters.warehouse_id === null,
                    highlighted: list.highlightedIndex === 0,
                  }"
                  @mouseenter="list.highlightedIndex = 0"
                  @click="list.selectWarehouse(null)"
                >
                  <span>Semua gudang (dalam scope)</span>
                  <svg v-if="list.draftFilters.warehouse_id === null" class="icon check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </li>

                <li
                  v-for="(w, idx) in list.filteredWarehouses"
                  :key="w.id"
                  role="option"
                  :aria-selected="list.draftFilters.warehouse_id === w.id"
                  class="combobox-option"
                  :class="{
                    selected: list.draftFilters.warehouse_id === w.id,
                    highlighted: list.highlightedIndex === idx + 1,
                  }"
                  @mouseenter="list.highlightedIndex = idx + 1"
                  @click="list.selectWarehouse(w.id)"
                >
                  <span class="warehouse-option-text">
                    <span class="wh-code">{{ w.code }}</span>
                    <span>{{ w.name }}</span>
                  </span>
                  <svg v-if="list.draftFilters.warehouse_id === w.id" class="icon check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </li>

                <li v-if="list.filteredWarehouses.length === 0" class="combobox-empty">
                  Gudang "{{ list.warehouseQuery }}" tidak ditemukan
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Per Page -->
        <div class="field field-small">
          <label class="field-label" for="per-page-select">Per page</label>
          <select id="per-page-select" v-model.number="list.draftFilters.per_page" class="control">
            <option :value="10">10</option>
            <option :value="15">15</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </div>

        <!-- Actions -->
        <div class="field field-actions">
          <span class="field-label sr-only">Aksi</span>
          <div class="action-buttons">
            <button
              class="btn btn-primary"
              :class="{ 'btn-attention': list.hasUnappliedChanges }"
              type="button"
              @click="list.applyFilters"
            >
              Terapkan
            </button>
            <button
              v-if="list.hasActiveFilters || list.hasUnappliedChanges"
              class="btn btn-ghost"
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

defineProps<{ list: ProductListPageState }>()
</script>

