# Kontrak API & Mekanisme Auth (FE-01)

Catatan ini jadi acuan implementasi FE. Sumber: `projectt-be/README.md`, `projectt-be/docs/api.md`, `projectt-be/routes/api.php`, dan pengecekan langsung kode controller.

## Mekanisme login
- Endpoint: `POST /api/login` (public).
- Body: `{ "email": string, "password": string }`.
- Response 200: `{ "token": "<plain-text-sanctum-token>", "user": { id, name, email, role, warehouses[] } }`.
- Response error validasi/kredensial salah: `422` dengan pesan Laravel (`message` / `errors`).
- Token dipakai sebagai Bearer token: header `Authorization: Bearer <token>` pada semua request auth.
- Logout: `POST /api/logout` (auth) -> `{ "message": "Logout berhasil." }` dan token aktif dihapus.
- User saat ini: `GET /api/me` (auth) -> `{ "data": { id, name, email, role, warehouses[] } }`.

### Keputusan FE (disimpan sebagai apa)
- Token disimpan di cookie (`auth_token`) lewat `useCookie` Nuxt (bukan hardcode, bukan localStorage manual).
- Alasan: cookie dibaca konsisten di sisi client Nuxt, mudah dihapus saat logout, dan tidak menempel di source. (Sesi hilang kalau cookie dihapus; ini perilaku yang diterima untuk tes/dev.)
- Data user (id/name/email/role/warehouses) disimpan di Pinia auth store (state in-memory) dan di-hydrate ulang lewat `GET /api/me` saat refresh halaman jika token masih ada.

## User seed (untuk pengujian manual)
Password seed sama untuk semua user: `password` (dari seeder). Password **tidak ditulis di source FE**; user mengetik manual di form login.

| Nama | Email | Role | Gudang |
|---|---|---|---|
| Manager All Regions | manager.all@example.test | manager | JKT-01, SBY-01, BDG-01, MDN-01 |
| Manager Jakarta | manager.jkt@example.test | manager | JKT-01 |
| Staff Jakarta | staff.jkt@example.test | staff | JKT-01 |
| Staff Surabaya | staff.sby@example.test | staff | SBY-01 |
| Purchasing Officer | purchasing@example.test | purchasing | JKT-01, SBY-01 |
| Internal Auditor | auditor@example.test | auditor | JKT-01, SBY-01, BDG-01, MDN-01 |

## Endpoint yang dipakai FE

### Gudang & kategori (untuk filter/form)
- `GET /api/warehouses` (auth) -> `{ "data": [ { id, name, code, is_active } ] }` (hanya gudang aktif milik user, sudah di-scope backend).
- `GET /api/categories` (auth) -> `{ "data": [ { id, name } ] }`.

> Catatan kontrak: dua endpoint ini ditambahkan di BE (`feat/fe-support-endpoints`) karena FE butuh sumber gudang/kategori dari API (bukan hardcode). `me/login` juga diperkaya agar mengembalikan relasi `warehouses` aktif.

### Daftar produk + stok (cached)
- `GET /api/products` (auth, role: staff/manager/purchasing/auditor)
- Query: `category_id?`, `warehouse_id?` (harus dalam scope), `search?`, `page?`, `per_page?` (max 100).
- Header response: `X-Cache: HIT|MISS`.
- Response 200: paginator Laravel `{ current_page, data: Product[], ..., last_page, per_page, total }`.
- `Product`: `{ id, sku, name, category_id, unit, reorder_level, is_active, stocks: Stock[] }`
- `Stock`: `{ id, product_id, warehouse_id, quantity, ... }` (hanya gudang dalam scope/target).
- Error: `403` jika `warehouse_id` di luar scope.

### Movement stok
- `POST /api/movements/in` (staff, manager) body: `{ product_id, warehouse_id, quantity, note? }` -> `201 { data: Movement }`
- `POST /api/movements/out` (staff, manager) body sama -> `201 { data: Movement }` / `422` stok kurang.
- `POST /api/movements/transfer` (manager) body: `{ product_id, from_warehouse_id, to_warehouse_id, quantity, note? }` -> `201 { data: { out: Movement, in: Movement } }`
- `POST /api/movements/adjust` (manager) body: `{ product_id, warehouse_id, quantity(delta +-), note(wajib) }` -> `201 { data: Movement }`
- `Movement`: `{ id, product_id, warehouse_id, type, quantity, note, created_by, created_at }`.

### Read-only (jika sempat)
- `GET /api/products/{product}/movements` (auditor, manager) query: `warehouse_id?`, `page?`, `per_page?`; hasil hanya mencakup gudang dalam scope dan diurutkan terbaru.
- `GET /api/stocks/low` (purchasing, manager) query: `warehouse_id?`, `page?`, `per_page?`; hasil memuat stok di bawah reorder level dan disegarkan setiap halaman dibuka atau di-refresh.

## Error format (yang perlu ditangani FE)
- `401`: unauthenticated -> redirect login + clear session.
- `403`: di luar scope / role tidak boleh -> tampilkan pesan.
- `422`: validasi / stok tidak cukup -> tampilkan pesan (`message` / `errors`).
- `5xx`/network: tampilkan error + opsi coba lagi.
