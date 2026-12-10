export interface ProductListKeyInput {
  category_id?: number | null
  warehouse_id?: number | null
  search?: string | null
  page?: number
  per_page?: number
}

/**
 * Bentuk key cache yang stabil untuk kombinasi filter list produk.
 * Dinormalisasi: urutan field tetap, nilai kosong/null dibuang, angka di-cast.
 * Tujuan: filter yang secara logika sama selalu menghasilkan key yang sama.
 */
export function buildProductListKey(input: ProductListKeyInput): string {
  const normalized: Record<string, number | string> = {}

  if (input.category_id != null && input.category_id !== 0) {
    normalized.category_id = Number(input.category_id)
  }
  if (input.warehouse_id != null && input.warehouse_id !== 0) {
    normalized.warehouse_id = Number(input.warehouse_id)
  }
  const search = input.search?.trim()
  if (search) {
    normalized.search = search
  }

  normalized.page = Number(input.page ?? 1)
  normalized.per_page = Number(input.per_page ?? 15)

  // Urutan key eksplisit agar stabil (bukan bergantung urutan properti input).
  const ordered = {
    category_id: normalized.category_id,
    page: normalized.page,
    per_page: normalized.per_page,
    search: normalized.search,
    warehouse_id: normalized.warehouse_id,
  }

  // Buang field opsional yang kosong.
  const compact: Record<string, number | string> = {}
  for (const [k, v] of Object.entries(ordered)) {
    if (v !== undefined && v !== null && !Number.isNaN(v)) {
      compact[k] = v
    }
  }

  return JSON.stringify(compact)
}

/** Parse key kembali ke object (untuk invalidasi berbasis gudang). */
export function parseProductListKey(key: string): ProductListKeyInput {
  try {
    return JSON.parse(key) as ProductListKeyInput
  } catch {
    return {}
  }
}
