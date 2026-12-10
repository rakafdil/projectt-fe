export type UserRole = 'staff' | 'manager' | 'purchasing' | 'auditor'

export interface Warehouse {
  id: number
  name: string
  code: string
  is_active: boolean
}

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  warehouses: Warehouse[]
}

export interface LoginResponse {
  token: string
  user: AuthUser
}

export interface MeResponse {
  data: AuthUser
}

export interface Category {
  id: number
  name: string
}

export interface Stock {
  id: number
  product_id: number
  warehouse_id: number
  quantity: number
}

export interface Product {
  id: number
  sku: string
  name: string
  category_id: number
  unit: string
  reorder_level: number
  is_active: boolean
  stocks: Stock[]
}

export interface PaginatedResponse<T> {
  current_page: number
  data: T[]
  last_page: number
  per_page: number
  total: number
}

export interface ProductListFilters {
  category_id?: number | null
  warehouse_id?: number | null
  search?: string
  page: number
  per_page: number
}

export type MovementType = 'in' | 'out' | 'transfer' | 'adjust'

export interface StockMovement {
  id: number
  product_id: number
  warehouse_id: number
  type: MovementType
  quantity: number
  note: string | null
  created_by: number
  created_at: string
  warehouse?: { id: number; name: string; code: string }
  creator?: { id: number; name: string; role: UserRole }
}

export interface LowStockItem {
  id: number
  product_id: number
  warehouse_id: number
  quantity: number
  sku: string
  product_name: string
  unit: string
  reorder_level: number
  warehouse_name: string
  warehouse_code: string
}

export interface ApiErrorData {
  message?: string
  errors?: Record<string, string[]>
}
