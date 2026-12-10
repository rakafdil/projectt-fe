import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import type { ProductListFilters } from '~/types/api'

const DEFAULT_PAGE = 1
const DEFAULT_PER_PAGE = 15
const ALLOWED_PER_PAGE = new Set([10, 15, 25, 50])

function positiveInteger(value: LocationQuery[string]): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export function parseProductListQuery(query: LocationQuery): ProductListFilters {
  const requestedPerPage = positiveInteger(query.per_page)

  return {
    category_id: positiveInteger(query.category_id),
    warehouse_id: positiveInteger(query.warehouse_id),
    search: typeof query.search === 'string' ? query.search.trim() : '',
    page: positiveInteger(query.page) ?? DEFAULT_PAGE,
    per_page: requestedPerPage && ALLOWED_PER_PAGE.has(requestedPerPage)
      ? requestedPerPage
      : DEFAULT_PER_PAGE,
  }
}

export function buildProductListQuery(
  filters: ProductListFilters,
  currentQuery: LocationQuery,
): LocationQueryRaw {
  const query: LocationQueryRaw = {
    ...currentQuery,
    page: String(filters.page),
    per_page: String(filters.per_page),
  }

  if (filters.category_id != null) {
    query.category_id = String(filters.category_id)
  } else {
    delete query.category_id
  }

  if (filters.warehouse_id != null) {
    query.warehouse_id = String(filters.warehouse_id)
  } else {
    delete query.warehouse_id
  }

  const search = filters.search?.trim()
  if (search) {
    query.search = search
  } else {
    delete query.search
  }

  return query
}
