import type { Category, Product, ProductListFilters } from '~/types/api'
import { buildProductListQuery, parseProductListQuery } from '~/utils/productListQuery'

type DropdownKey = 'category' | 'warehouse'

function normalizeFilters(raw: ProductListFilters): ProductListFilters {
  return {
    search: raw.search ?? '',
    category_id: raw.category_id ?? null,
    warehouse_id: raw.warehouse_id ?? null,
    page: raw.page || 1,
    per_page: raw.per_page || 15,
  }
}

function sameFilters(left: ProductListFilters, right: ProductListFilters): boolean {
  return (left.category_id ?? null) === (right.category_id ?? null)
    && (left.warehouse_id ?? null) === (right.warehouse_id ?? null)
    && (left.search ?? '') === (right.search ?? '')
    && left.page === right.page
    && left.per_page === right.per_page
}

export function useProductListPage() {
  const auth = useAuthStore()
  const listStore = useProductListStore()
  const { apiFetch } = useApi()
  const route = useRoute()
  const router = useRouter()

  const categories = ref<Category[]>([])

  const initialFilters = normalizeFilters(parseProductListQuery(route.query))

  // Filter yang sudah diterapkan (dipakai store/API/pagination)
  const appliedFilters = reactive<ProductListFilters>({ ...initialFilters })
  // Filter draft di form (baru diterapkan saat klik Terapkan)
  const draftFilters = reactive<ProductListFilters>({ ...initialFilters })

  const currentEntry = computed(() => listStore.getEntry(appliedFilters))
  const products = computed<Product[]>(() => currentEntry.value.data?.data ?? [])

  const hasUnappliedChanges = computed(() => {
    return (draftFilters.search?.trim() ?? '') !== (appliedFilters.search?.trim() ?? '')
      || draftFilters.category_id !== appliedFilters.category_id
      || draftFilters.warehouse_id !== appliedFilters.warehouse_id
      || draftFilters.per_page !== appliedFilters.per_page
  })

  const hasActiveFilters = computed(() => {
    return Boolean(appliedFilters.search?.trim())
      || appliedFilters.category_id !== null
      || appliedFilters.warehouse_id !== null
  })

  // Searchable dropdown state
  const openDropdown = ref<DropdownKey | null>(null)
  const categoryQuery = ref('')
  const warehouseQuery = ref('')
  const highlightedIndex = ref(0)

  const categoryDropdownRef = ref<HTMLElement | null>(null)
  const warehouseDropdownRef = ref<HTMLElement | null>(null)
  const categorySearchInput = ref<HTMLInputElement | null>(null)
  const warehouseSearchInput = ref<HTMLInputElement | null>(null)

  const filteredCategories = computed(() => {
    const q = categoryQuery.value.trim().toLowerCase()
    if (!q) return categories.value
    return categories.value.filter((c) => c.name.toLowerCase().includes(q))
  })

  const filteredWarehouses = computed(() => {
    const q = warehouseQuery.value.trim().toLowerCase()
    if (!q) return auth.warehouses
    return auth.warehouses.filter((w) => {
      const full = `${w.code} - ${w.name}`.toLowerCase()
      return w.code.toLowerCase().includes(q) || w.name.toLowerCase().includes(q) || full.includes(q)
    })
  })

  const selectedCategoryLabel = computed(() => {
    if (draftFilters.category_id === null) return 'Semua kategori'
    return categories.value.find((c) => c.id === draftFilters.category_id)?.name ?? `#${draftFilters.category_id}`
  })

  const selectedWarehouseLabel = computed(() => {
    if (draftFilters.warehouse_id === null) return 'Semua gudang (dalam scope)'
    const w = auth.warehouses.find((x) => x.id === draftFilters.warehouse_id)
    return w ? `${w.code} - ${w.name}` : `Gudang ${draftFilters.warehouse_id}`
  })

  watch(categoryQuery, () => { highlightedIndex.value = 0 })
  watch(warehouseQuery, () => { highlightedIndex.value = 0 })

  async function toggleDropdown(key: DropdownKey) {
    if (openDropdown.value === key) {
      openDropdown.value = null
      return
    }

    openDropdown.value = key
    highlightedIndex.value = 0

    if (key === 'category') {
      categoryQuery.value = ''
      await nextTick()
      categorySearchInput.value?.focus()
    } else {
      warehouseQuery.value = ''
      await nextTick()
      warehouseSearchInput.value?.focus()
    }
  }

  function selectCategory(id: number | null) {
    draftFilters.category_id = id
    openDropdown.value = null
  }

  function selectWarehouse(id: number | null) {
    draftFilters.warehouse_id = id
    openDropdown.value = null
  }

  function onTriggerKeydown(e: KeyboardEvent, key: DropdownKey) {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      void toggleDropdown(key)
    } else if (e.key === 'Escape') {
      openDropdown.value = null
    }
  }

  function onMenuKeydown(e: KeyboardEvent, key: DropdownKey) {
    const totalItems = (key === 'category' ? filteredCategories.value.length : filteredWarehouses.value.length) + 1

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      highlightedIndex.value = (highlightedIndex.value + 1) % totalItems
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      highlightedIndex.value = (highlightedIndex.value - 1 + totalItems) % totalItems
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (key === 'category') {
        if (highlightedIndex.value === 0) selectCategory(null)
        else {
          const chosen = filteredCategories.value[highlightedIndex.value - 1]
          if (chosen) selectCategory(chosen.id)
        }
      } else {
        if (highlightedIndex.value === 0) selectWarehouse(null)
        else {
          const chosen = filteredWarehouses.value[highlightedIndex.value - 1]
          if (chosen) selectWarehouse(chosen.id)
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      openDropdown.value = null
    }
  }

  function handleClickOutside(event: MouseEvent) {
    if (!openDropdown.value) return
    const target = event.target as Node
    if (openDropdown.value === 'category' && categoryDropdownRef.value && !categoryDropdownRef.value.contains(target)) {
      openDropdown.value = null
    }
    if (openDropdown.value === 'warehouse' && warehouseDropdownRef.value && !warehouseDropdownRef.value.contains(target)) {
      openDropdown.value = null
    }
  }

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
      categories.value = []
    }
  }

  async function loadList(force = false) {
    try {
      await listStore.fetchList({ ...appliedFilters }, { force })
    } catch {
      // Error sudah disimpan di entry store; UI menampilkan dari entry.error.
    }
  }

  async function syncQueryAndLoad() {
    await router.replace({ query: buildProductListQuery(appliedFilters, route.query) })
    await loadList(false)
  }

  function applyFilters() {
    openDropdown.value = null
    const normalizedSearch = draftFilters.search?.trim() ?? ''
    draftFilters.search = normalizedSearch
    draftFilters.page = 1

    Object.assign(appliedFilters, {
      search: normalizedSearch,
      category_id: draftFilters.category_id,
      warehouse_id: draftFilters.warehouse_id,
      per_page: draftFilters.per_page,
      page: 1,
    })

    void syncQueryAndLoad()
  }

  function resetFilters() {
    openDropdown.value = null
    const defaults: ProductListFilters = {
      search: '',
      category_id: null,
      warehouse_id: null,
      page: 1,
      per_page: 15,
    }
    Object.assign(draftFilters, defaults)
    Object.assign(appliedFilters, defaults)
    void syncQueryAndLoad()
  }

  function refreshList() {
    void loadList(true)
  }

  function goPage(page: number) {
    appliedFilters.page = page
    draftFilters.page = page
    void syncQueryAndLoad()
  }

  async function onMovementSubmitted(affectedWarehouseIds: number[]) {
    listStore.invalidate(affectedWarehouseIds)
    await loadList(true)
  }

  onMounted(async () => {
    document.addEventListener('mousedown', handleClickOutside)
    await loadCategories()
    await router.replace({ query: buildProductListQuery(appliedFilters, route.query) })
    await loadList(false)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('mousedown', handleClickOutside)
  })

  watch(
    () => route.query,
    (query) => {
      const nextFilters = normalizeFilters(parseProductListQuery(query))
      if (sameFilters(appliedFilters, nextFilters)) return

      Object.assign(appliedFilters, nextFilters)
      Object.assign(draftFilters, nextFilters)
      void loadList(false)
    },
  )

  return reactive({
    auth,
    categories,
    appliedFilters,
    draftFilters,
    currentEntry,
    products,
    hasUnappliedChanges,
    hasActiveFilters,
    openDropdown,
    categoryQuery,
    warehouseQuery,
    highlightedIndex,
    categoryDropdownRef,
    warehouseDropdownRef,
    categorySearchInput,
    warehouseSearchInput,
    filteredCategories,
    filteredWarehouses,
    selectedCategoryLabel,
    selectedWarehouseLabel,
    toggleDropdown,
    selectCategory,
    selectWarehouse,
    onTriggerKeydown,
    onMenuKeydown,
    warehouseCode,
    warehouseLabel,
    categoryName,
    formatTime,
    timeAgo,
    applyFilters,
    resetFilters,
    refreshList,
    goPage,
    onMovementSubmitted,
  })
}

export type ProductListPageState = ReturnType<typeof useProductListPage>




