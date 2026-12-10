# Multi-Warehouse Inventory — Frontend (`projectt-fe`)

Frontend **Nuxt 3 + Pinia + Tailwind CSS** untuk aplikasi inventori multi-gudang dengan *client-side caching* pada daftar produk dan stok per gudang. Aplikasi ini berkomunikasi dengan backend API terpisah (`projectt-be`, Laravel).

## Deployment & Akun Demo

- **URL Aplikasi:** https://projectt-fe.vercel.app/
- **Default password semua user dummy:** `password`

> **Catatan:** Daftar user seed ditampilkan di halaman `/login` khusus untuk mempermudah pengujian role dan cakupan (*scope*) gudang di lingkungan dev/demo. Jangan gunakan pola daftar user terbuka seperti ini di produksi.

| Nama | Email | Role | Gudang dalam Scope |
|---|---|---|---|
| Manager All Regions | `manager.all@example.test` | `manager` | `JKT-01`, `SBY-01`, `BDG-01`, `MDN-01` |
| Manager Jakarta | `manager.jkt@example.test` | `manager` | `JKT-01` |
| Staff Jakarta | `staff.jkt@example.test` | `staff` | `JKT-01` |
| Staff Surabaya | `staff.sby@example.test` | `staff` | `SBY-01` |
| Purchasing Officer | `purchasing@example.test` | `purchasing` | `JKT-01`, `SBY-01` |
| Internal Auditor | `auditor@example.test` | `auditor` | `JKT-01`, `SBY-01`, `BDG-01`, `MDN-01` |

---

## Ringkasan Fitur (berdasarkan `docs/tickets.md`)

Seluruh tiket wajib (`FE-00` s.d. `FE-12`) serta tiket opsional (`FE-13`, `FE-14`) telah diimplementasikan:

1. **Autentikasi, Session & Isolasi Cache (`FE-01` – `FE-03`)**
   - Halaman `/login` menampilkan user seed untuk memilih email/role dengan cepat, sementara password tetap diisi manual (tidak di-hardcode di source).
   - Token Sanctum disimpan di cookie `auth_token` (`useCookie`) dan data user di-hydrate ulang melalui `GET /api/me` saat refresh halaman.
   - Route guard (`middleware/auth.ts`, `middleware/guest.ts`, `middleware/role.ts`) melindungi halaman terautentikasi dan akses berbasis role.
   - Store cache daftar produk (`useProductListStore`) dikosongkan total (`$reset()`) saat `logout()` dan sebelum `login()` user baru agar data/scope user sebelumnya tidak pernah bocor.

2. **UI Sadar Role & Scope Gudang (`FE-04`)**
   - Header menampilkan nama, role (`staff`, `manager`, `purchasing`, `auditor`), serta daftar gudang yang ditugaskan ke user.
   - Opsi gudang pada filter dan form sepenuhnya diambil dari API/data user (`auth.warehouses`), bukan hardcode.
   - Kontrol tulis (movement) disembunyikan bagi role yang tidak berwenang (`auditor`, `purchasing`), sedangkan otorisasi akhir tetap ditegakkan oleh backend.

3. **Client-Side Cache per Filter & TTL Konfigurabel (`FE-05` – `FE-08`)**
   - TTL cache dibaca dari `runtimeConfig.public.listCacheTtlSeconds` (env `NUXT_PUBLIC_LIST_CACHE_TTL_SECONDS`, default `120` detik), bukan angka hardcode.
   - Cache store (`stores/productList.ts`) di-key per kombinasi filter yang dinormalisasi lewat `buildProductListKey` (`utils/cacheKey.ts`): `category_id`, `warehouse_id`, `search` (di-trim), `page`, dan `per_page`.
   - Kembali ke filter/halaman yang sama selama masih dalam TTL akan mengembalikan data dari store tanpa request jaringan baru; request bersamaan dengan key identik di-dedupe lewat `inFlight`.
   - Filter dan paginasi pada `/` tersinkron dengan query URL, disertai indikator **last updated** berbasis `fetchedAt` pada entri store dan tombol **Refresh** paksa (`force: true`).

4. **Form Movement, Invalidation & Penanganan Error (`FE-09` – `FE-10`)**
   - Mendukung pencatatan movement `in` dan `out` (`staff`, `manager`), serta `transfer` dan `adjust` (`manager`) pada `components/MovementForm.vue`.
   - Setelah write sukses, entri cache untuk gudang yang terdampak (termasuk entri tanpa filter gudang / agregat semua gudang) di-invalidasi lalu daftar yang sedang aktif langsung di-refetch.
   - Menangani state loading, kosong, serta error dengan jelas (401 membersihkan sesi dan mengarahkan ke `/login`, 403/422 menampilkan pesan backend, dan kegagalan refresh tetap mempertahankan data lama yang masih ada disertai peringatan).

5. **Halaman Khusus Role (`FE-13` – `FE-14`)**
   - **Stok Rendah (`/low-stock`)** untuk `purchasing` & `manager`: menampilkan stok di bawah `reorder_level` dalam cakupan gudang user, dimuat langsung dari API saat dibuka atau di-refresh.
   - **Riwayat Movement (`/movement-history`)** untuk `auditor` & `manager`: tampilan *read-only* riwayat movement per produk pada gudang dalam scope user, dimuat langsung dari server tanpa kontrol tulis.

---

## Tech Stack & Struktur Utama

- **Framework:** Nuxt 3 (`^3.21.11`), Vue 3 (`^3.5.40`)
- **State Management:** Pinia (`^4.1.0`, `@pinia/nuxt`)
- **Styling:** Tailwind CSS (`@nuxtjs/tailwindcss`)
- **Testing:** Vitest (`^5.1.2`) + `happy-dom`

```text
├── components/        # MovementForm, ProductFilters, ProductTable, SearchableSelect
├── composables/       # useApi.ts, useProductListPage.ts
├── docs/              # tickets.md, api-contract.md
├── layouts/           # default.vue (header, navigasi role, info user/gudang, logout)
├── middleware/        # auth.ts, guest.ts, role.ts
├── pages/             # index.vue (/), login.vue, low-stock.vue, movement-history.vue
├── stores/            # auth.ts, productList.ts
├── tests/             # auth.store.test.ts, productList.store.test.ts, productListPage.test.ts
├── types/             # api.ts
└── utils/             # cacheKey.ts, apiError.ts, productListQuery.ts
```

---

## Menjalankan Secara Lokal

### Prasyarat
- **Bun** (disarankan, proyek menggunakan `bun.lock`)
- Backend `projectt-be` berjalan secara lokal (default `http://localhost:8000`) dan database sudah di-seed.

### Konfigurasi Environment
Salin `.env.example` menjadi `.env` lalu sesuaikan jika perlu:

```bash
cp .env.example .env
```

Variabel di `.env.example`:
- `NUXT_PUBLIC_API_BASE=http://localhost:8000` — Base URL backend API Laravel.
- `NUXT_PUBLIC_LIST_CACHE_TTL_SECONDS=120` — TTL cache daftar produk di frontend (detik), diselaraskan dengan `STOCK_CACHE_TTL` di backend.

### Perintah (dari `package.json`)

```bash
# Install dependensi
bun install

# Jalankan development server (http://localhost:3000)
bun run dev

# Build produksi
bun run build

# Preview hasil build produksi
bun run preview

# Jalankan unit test (Vitest)
bun run test

# Jalankan unit test dalam mode watch
bun run test:watch
```

---

## Dokumen Terkait

- Daftar tiket & acceptance criteria: [docs/tickets.md](docs/tickets.md)
- Kontrak API & mekanisme autentikasi: [docs/api-contract.md](docs/api-contract.md)
- Panduan kerja & aturan proyek: [AGENTS.md](AGENTS.md)
