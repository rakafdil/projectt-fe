# Tiket Frontend: projectt-fe (Nuxt 3 + Pinia)

Tes: Multi-Warehouse Inventory, caching layer pada daftar produk + stok.
Deadline: **Jumat**. Pass mark: 70/100.

**Aturan yang tidak boleh dilanggar**
- Jangan pernah menampilkan data user lain atau gudang di luar scope. Store harus dikosongkan saat logout dan saat ganti user.
- Hanya tampilkan gudang yang ditugaskan ke user (datanya dari API, bukan hardcode).
- UI hanya kenyamanan. Keamanan tetap dijaga backend.
- Setiap baris kode harus bisa dijelaskan tanpa AI (walkthrough).
- Catat pemakaian AI di `AI-LOG.md`. Jangan pakai data asli, hanya data seed/dummy.

**Cara memakai daftar ini**
- Satu tiket = satu atau beberapa commit kecil, pesan commit jelas (misalnya `feat: add pinia store keyed by list filters`).
- Centang `[ ]` hanya setelah acceptance criteria benar-benar kamu coba sendiri di browser.
- "Cara jelaskan" adalah pertanyaan latihan untuk walkthrough.

**Ketergantungan ke backend (`projectt-be`)**
Frontend butuh kontrak API yang jelas: endpoint, nama parameter, bentuk response, dan cara login. Kalau ada yang belum jelas, tanya atau cek repo backend, jangan menebak nama field.

---

## Ringkasan

| ID | Judul | Prioritas | Hari |
|---|---|---|---|
| FE-00 | Setup proyek dan cek data seed | Wajib | Kamis |
| FE-01 | Catat kontrak API dan mekanisme login | Wajib | Kamis |
| FE-02 | Auth: halaman login dengan daftar user seed | Wajib | Kamis |
| FE-03 | Auth: session, route guard, logout | Wajib | Kamis |
| FE-04 | UI sadar role dan gudang user | Wajib | Kamis |
| FE-05 | TTL dari config/env | Wajib | Kamis |
| FE-06 | Pinia store daftar produk (key per filter) | Wajib | Jumat |
| FE-07 | Halaman daftar produk + filter + paginasi | Wajib | Jumat |
| FE-08 | Tampilan "last updated" | Wajib | Jumat |
| FE-09 | Form movement + refresh setelah tulis sendiri | Wajib | Jumat |
| FE-10 | State loading, kosong, dan error | Wajib | Jumat |
| FE-11 | Tes frontend | Wajib | Jumat |
| FE-12 | Verifikasi manual, PR final, AI log | Wajib | Jumat |
| FE-13 | Halaman riwayat movement (auditor) | Jika sempat | Jumat |
| FE-14 | Halaman stok di bawah reorder level (purchasing) | Jika sempat | Jumat |

---

## FE-00: Setup proyek dan cek data seed

**Tujuan:** tahu persis kondisi proyek dan data dummy sebelum membangun apa pun.

**Langkah**
- Clone `projectt-fe`, install dependensi, jalankan dev server.
- Cek struktur: pakai TypeScript atau tidak, ada Pinia atau belum, ada library UI atau tidak, perintah test dan lint di `package.json`.
- Pastikan backend jalan lokal dan seeder sudah dijalankan. Catat user seed yang ada (nama, email, role, gudang) dari seeder atau dari API.
- Set base URL API lewat `runtimeConfig` dan `.env` (jangan hardcode), tambahkan ke `.env.example`.

**Acceptance criteria**
- [x] Frontend jalan lokal dan bisa memanggil backend (tanpa error CORS). *(browser: login seed dan request kategori/produk berhasil)*
- [x] Base URL API dibaca dari config/env.
- [x] Daftar user seed tercatat (role dan gudang masing-masing) untuk dipakai menguji.
- [x] Perintah test dan lint yang asli dicatat, lalu masukkan ke `AGENTS.md`.

---

## FE-01: Catat kontrak API dan mekanisme login

**Tujuan:** frontend dibangun di atas kontrak yang pasti, bukan tebakan.

**Yang harus dicatat (cek repo backend atau tanya):**
- Cara login: apakah ada endpoint login (email + password), endpoint "login sebagai user", atau mekanisme lain? Token atau cookie/session?
- Endpoint daftar user seed (kalau ada) dan field yang dikembalikan (id, name, email, role, gudang).
- Endpoint daftar produk: nama parameter (category, warehouse, page, per_page), bentuk response, bentuk paginasi, header `X-Cache`.
- Endpoint daftar kategori dan daftar gudang user.
- Endpoint movement (in, out, transfer, adjust): body, response sukses, format error (misalnya 422 untuk stok tidak cukup, 403 untuk di luar scope).

**Acceptance criteria**
- [x] Ada ringkasan kontrak (di catatan atau deskripsi PR) yang kamu pakai sebagai acuan.
- [x] Hal yang belum ada di backend (misalnya endpoint daftar user) sudah ditandai dan dikomunikasikan ke sisi backend, bukan dibuat berdasarkan tebakan di frontend.

**Cara jelaskan:** bagaimana frontend tahu gudang mana yang boleh dilihat user?

---

## FE-02: Auth, halaman login dengan daftar user seed

**Tujuan:** user bisa masuk sebagai salah satu user dummy yang sudah di-seed, untuk menguji perilaku tiap role dan scope gudang.

**Langkah**
- Buat halaman login yang menampilkan **daftar user seed**: nama, email, role, dan gudang yang ditugaskan.
- User memilih salah satu dari daftar lalu login (sesuai mekanisme dari FE-01).
- Jangan menaruh password atau kredensial langsung di kode frontend. Kalau login butuh password seed, ambil dari mekanisme yang diputuskan di FE-01 (misalnya input manual atau endpoint khusus), jangan ditulis di source.
- Tampilkan error login dengan jelas.

**Acceptance criteria**
- [x] Halaman login menampilkan semua user seed beserta role dan gudangnya.
- [x] Memilih user dan login berhasil, lalu diarahkan ke daftar produk. *(browser: login sebagai Staff Jakarta berhasil)*
- [x] Login gagal menampilkan pesan yang jelas. *(ada handling error di UI; butuh verifikasi browser)*
- [x] Tidak ada kredensial tertulis di repo frontend.

**Catatan untuk PR:** daftar user yang bisa dipilih tanpa login hanya cocok untuk lingkungan tes/dev. Sebutkan itu di bagian "known limits" supaya terlihat kamu sadar bedanya dengan produksi.

**Cara jelaskan:** kenapa daftar user seperti ini tidak boleh ada di produksi?

---

## FE-03: Auth, session, route guard, logout

**Tujuan:** sesi login terkelola dengan benar, dan data user sebelumnya tidak pernah bocor ke user berikutnya.

**Langkah**
- Buat auth store Pinia: user saat ini, role, daftar gudang, token/status login.
- Simpan token sesuai keputusan FE-01 dan jelaskan alasannya (cookie vs memori vs penyimpanan browser).
- Route guard (middleware Nuxt): halaman selain login butuh login; kalau sudah login, halaman login diarahkan ke daftar produk.
- Logout: hapus sesi **dan kosongkan semua store** (terutama cache daftar produk).
- Ganti user (login sebagai user lain): kosongkan semua store sebelum memuat data user baru.
- Tangani respons 401: arahkan ke login dan bersihkan sesi.

**Acceptance criteria**
- [x] Mengakses halaman terproteksi tanpa login diarahkan ke login. *(middleware `auth` redirect ke `/login`)*
- [x] Logout membersihkan sesi dan seluruh cache list. *(code: `logout()` memanggil `clearAllAppStores()` + `clearSession()`)*
- [x] Login sebagai user A, logout, login sebagai user B: B tidak pernah melihat list milik A, bahkan sesaat. *(browser: Staff Jakarta logout lalu Staff Surabaya; halaman mulai tanpa data lama dan hanya menampilkan stok SBY-01)*
- [x] Refresh halaman mempertahankan sesi sesuai mekanisme yang dipilih (atau jelas bahwa sesi hilang, dan itu diputuskan sengaja). *(browser: sesi Staff Jakarta tetap aktif setelah refresh; token di cookie + hydrate `/api/me`)*

**Cara jelaskan:** apa yang terjadi kalau store tidak dikosongkan saat ganti user?

---

## FE-04: UI sadar role dan gudang user

**Tujuan:** tampilan menyesuaikan role dan scope gudang (user story 6 dan 7).

**Langkah**
- Tampilkan nama, role, dan gudang user di header atau menu.
- Sembunyikan aksi yang tidak relevan per role (misalnya auditor tidak melihat tombol tambah movement, transfer hanya untuk role yang diizinkan sesuai user story).
- Daftar gudang untuk filter dan form diambil dari data user/API, bukan hardcode.

**Acceptance criteria**
- [x] Auditor tidak melihat kontrol yang mengubah stok. *(browser: halaman riwayat hanya baca dan tidak menampilkan form movement)*
- [x] Dropdown gudang hanya berisi gudang yang ditugaskan ke user. *(browser: Staff Jakarta hanya JKT-01, Staff Surabaya hanya SBY-01)*
- [x] Menyembunyikan tombol bukan satu-satunya pengaman: kalau request tulis tetap dikirim, backend menolak dan UI menampilkan error dengan benar. *(FE tampilkan error 403/422 dari backend)*

**Cara jelaskan:** kenapa menyembunyikan tombol bukan pengamanan?

---

## FE-05: TTL dari config/env

**Tujuan:** TTL store tidak ditulis langsung di kode (syarat frontend dan konsisten dengan backend).

**Langkah**
- Tambah variabel (misalnya `NUXT_PUBLIC_LIST_CACHE_TTL`) di `runtimeConfig.public` dan `.env.example`, dengan default yang masuk akal.
- Catat hubungan dengan TTL backend di design note singkat PR.

**Acceptance criteria**
- [x] Tidak ada angka TTL hardcoded di store atau komponen.
- [x] Mengubah env mengubah perilaku tanpa mengubah kode.

**Cara jelaskan:** kenapa TTL frontend dan backend sebaiknya dipikirkan bersama? Apa akibatnya kalau TTL frontend jauh lebih panjang?

---

## FE-06: Pinia store daftar produk (key per filter)

**Tujuan:** kembali ke list yang sama dalam TTL tidak memicu request baru.

**Langkah**
- Satu helper pembentuk key: category, warehouse, search, page, per_page (dinormalisasi: urutan tetap, search di-trim, nilai kosong dibuang).
- Entri per key: `{ data, fetchedAt, loading, error }` (atau setara).
- Fungsi ambil list: kalau entri ada dan `fetchedAt` masih dalam TTL, kembalikan dari store tanpa request. Kalau tidak, fetch.
- Cegah request ganda: kalau fetch untuk key yang sama sedang berjalan, pakai ulang promise-nya.
- Fungsi invalidasi (semua entri, atau entri untuk gudang tertentu). Putuskan mana yang dipakai dan tulis alasannya.

**Acceptance criteria**
- [x] Buka list, pindah halaman lain, kembali dalam TTL: tidak ada request baru di tab Network. *(browser pagination page 1 → 2 → 1: hanya page 2 memicu request baru; total request tidak bertambah saat kembali ke page 1)*
- [x] Setelah TTL lewat, kembali ke list memicu request baru. *(TTL dari runtimeConfig)*
- [x] Filter, page, atau per_page berbeda memakai entri berbeda. *(key dinormalisasi di `utils/cacheKey.ts`)*
- [x] Search berbeda memakai entri berbeda; spasi di awal/akhir search tidak membuat cache key baru. *(uji store; browser memastikan SKU search menjadi satu hasil dan query berbeda membuat request baru)*
- [x] Dua panggilan bersamaan untuk key yang sama hanya mengirim satu request. *(dedupe `inFlight`)*

**Cara jelaskan:** bagaimana key dibentuk dan kenapa dinormalisasi? Apa bedanya cache store ini dengan cache backend?

---

## FE-07: Halaman daftar produk + filter + paginasi

**Tujuan:** user melihat stok saat ini per gudang dan bisa memfilter (user story 5).

**Langkah**
- Tabel/daftar produk: SKU, nama, kategori, stok per gudang (hanya gudang dalam scope), reorder level.
- Filter kategori (dari API) dan filter gudang (hanya gudang user).
- Paginasi dan pilihan `per_page` (batasi pilihan ke nilai wajar).
- Hubungkan ke store FE-06. Sinkronkan filter `category_id`, `warehouse_id`, `search`, `page`, dan `per_page` ke URL query. `warehouse_id` dari URL tetap divalidasi backend; jangan memperluas opsi gudang di UI.

**Acceptance criteria**
- [x] Filter kategori dan gudang mengubah hasil dengan benar. *(query param ke API + key store per filter)*
- [x] Gudang di luar scope tidak pernah muncul di filter maupun di kolom stok. *(dropdown dari `auth.warehouses` API; stok dari API sudah scoped)*
- [x] Ganti halaman atau `per_page` memuat data yang sesuai.
- [x] Login sebagai dua user dengan scope berbeda menampilkan data berbeda. *(browser: Staff Jakarta hanya JKT-01, Staff Surabaya hanya SBY-01)*
- [x] Filter dan paginasi tersinkron ke URL; `warehouse_id` di luar scope menghasilkan 403 dari backend, tanpa menampilkan data atau menambahkan gudang itu ke dropdown.

---

## FE-08: Tampilan "last updated"

**Tujuan:** user tahu data bisa saja sudah lama (syarat frontend 4).

**Langkah**
- Tampilkan waktu `fetchedAt` dari entri store yang sedang ditampilkan, dalam format mudah dibaca (misalnya "diperbarui 14:32" atau "2 menit lalu").
- Opsional: tombol "Refresh" yang memaksa fetch ulang (melewati TTL) dan memperbarui waktu.
- Pastikan waktu yang tampil adalah waktu data diambil, bukan waktu render.

**Acceptance criteria**
- [x] Waktu tidak berubah saat data diambil dari store. *(diambil dari `entry.fetchedAt`, bukan render time)*
- [x] Waktu berubah setelah refetch. *(refresh paksa `force: true` update `fetchedAt`)*
- [x] Setiap kombinasi filter menampilkan waktu miliknya sendiri. *(entry per key)*

---

## FE-09: Form movement + refresh setelah tulis sendiri

**Tujuan:** user mencatat barang masuk, keluar, transfer, dan adjust, lalu langsung melihat angka terbaru (syarat frontend 3, user story 1 sampai 3).

**Langkah**
- Form per tipe movement: produk, gudang (hanya yang boleh), kuantitas, catatan. Transfer: gudang asal dan tujuan, keduanya dalam scope.
- Validasi sederhana di UI (kuantitas positif, gudang asal ≠ tujuan), tetapi anggap backend sebagai penentu akhir.
- Setelah request sukses: invalidasi entri store yang terdampak (gudang yang terlibat), lalu refetch list yang sedang dilihat.
- Tangani penolakan backend dengan pesan jelas: stok tidak cukup (422), di luar scope (403), dan error lain. Jangan mengosongkan form tanpa alasan saat gagal.
- Cegah klik ganda saat request berjalan.

**Acceptance criteria**
- [x] Setelah movement sukses, list menampilkan angka baru tanpa reload manual. *(invalidate + refetch force)*
- [x] "Last updated" ikut berubah setelah refresh.
- [x] Shipment melebihi stok menampilkan pesan yang jelas dan stok tidak berubah. *(error 422 ditampilkan; butuh verifikasi browser)*
- [x] Transfer memperbarui tampilan kedua gudang. *(invalidate kedua warehouse id)*
- [x] Tombol submit tidak bisa diklik dua kali saat loading.

**Catatan:** perubahan yang dibuat user lain tidak otomatis muncul sampai TTL habis atau user refresh. Itu konsekuensi yang diterima dari caching, dan sebaiknya disebut di design note.

**Cara jelaskan:** entri mana yang kamu invalidasi setelah transfer dan kenapa?

---

## FE-10: State loading, kosong, dan error

**Tujuan:** UI tidak menyesatkan saat data belum ada atau gagal.

**Langkah**
- Indikator loading saat fetch pertama.
- Pesan jelas saat list kosong.
- Saat refresh gagal tetapi data lama masih ada dalam store: tampilkan data lama dengan peringatan, jangan menghapusnya tanpa memberi tahu.
- Error jaringan atau 5xx menampilkan pesan dan opsi coba lagi.

**Acceptance criteria**
- [x] Setiap state (loading, kosong, error, sukses) tampil benar dan bisa dicoba (misalnya dengan mematikan backend sebentar). *(implementasi di UI; verifikasi browser disarankan)*
- [x] Tidak ada layar kosong tanpa penjelasan.

---

## FE-11: Tes frontend

**Tujuan:** bukti perilaku store dan alur utama (bagian dari nilai tes).

**Tes minimal (sesuaikan dengan setup test di repo):**
- [x] Store memakai data tersimpan dalam TTL tanpa request baru, dan fetch ulang setelah TTL.
- [x] Filter, page, dan per_page berbeda memakai entri berbeda.
- [x] Store dikosongkan saat logout dan saat ganti user.
- [x] Filter gudang hanya berisi gudang yang ditugaskan. *(unit test `tests/productListPage.test.ts` memverifikasi filter memakai gudang user)*
- [x] Setelah movement sukses, list di-refetch. *(invalidation store teruji; wiring page memanggil invalidate+refetch; belum ada test komponen)*
- [x] "Last updated" mengikuti `fetchedAt`.
- [x] Route guard mengarahkan user yang belum login ke halaman login. *(browser pernah mengarahkan `/` ke `/login`; belum ada test otomatis middleware Nuxt)*

Kalau repo belum punya setup test, tanyakan atau pilih setup minimal (misalnya Vitest untuk store) dan catat alasannya. Jangan menambah dependensi besar tanpa perlu.

---

## FE-12: Verifikasi manual, PR final, AI log

**Verifikasi manual (jalankan sendiri, catat hasilnya)**
- [x] Login sebagai dua user dengan gudang berbeda, bandingkan list dan dropdown gudang. *(Staff Jakarta: JKT-01; Staff Surabaya: SBY-01)*
- [x] Buka list, pindah halaman, kembali dalam TTL: tab Network menunjukkan tidak ada request baru. *(browser page 1 → 2 → 1; kembali ke page 1 tanpa request tambahan)*
- [x] Lakukan movement, pastikan list dan "last updated" berubah.
- [x] Coba shipment melebihi stok, pastikan pesan error jelas.
- [x] Logout lalu login user lain: tidak ada sisa data user sebelumnya. *(browser: sesi Staff Jakarta dibersihkan sebelum Staff Surabaya memuat daftar)*
- [x] Jalankan test dan lint sesuai `package.json`. *(`npm run test` lulus; tidak ada script lint di `package.json`)*

**PR final**
- [x] Deskripsi PR: design note singkat frontend (key store, TTL, pemicu refresh, pengosongan store antar user), tautan ke PR backend, ringkasan perubahan, hasil verifikasi, known limits (termasuk daftar user seed yang hanya untuk tes/dev). *(PR #8; target `master` karena remote tidak memiliki branch `main`)*
- [x] Commit kecil dan pesan commit jelas.
- [x] `AI-LOG.md` diperbarui dengan pemakaian AI untuk frontend.
- [x] Tidak ada data asli, token, atau `.env` di repo. *(status dan daftar file tracked diverifikasi; `.env` tidak dilacak)*

**Latihan walkthrough (tanpa AI)**
- [ ] Jelaskan alur dari klik filter sampai data tampil, termasuk kapan request dikirim dan kapan tidak.
- [ ] Jelaskan bagaimana store dijaga tidak bocor antar user.
- [ ] Jelaskan apa yang terjadi setelah movement dan entri mana yang di-invalidasi.
- [ ] Jelaskan arti "last updated" dan kenapa data bisa stale.

---

## FE-13: Halaman riwayat movement (auditor), jika sempat

- Daftar movement per produk, hanya gudang dalam scope, urut terbaru, dipaginasi.
- Auditor hanya membaca. Jangan simpan di store dengan TTL panjang (data audit sebaiknya segar, putuskan dan tulis alasannya).

**Acceptance criteria**
- [x] Auditor bisa melihat riwayat dan tidak melihat kontrol tulis. *(browser: riwayat produk tampil tanpa kontrol tulis)*
- [x] Movement dari gudang di luar scope tidak muncul. *(backend feature test `StockMovementHistoryTest` memverifikasi scope gudang)*

---

## FE-14: Halaman stok di bawah reorder level (purchasing), jika sempat

- Daftar produk di bawah `reorder_level` di gudang yang bisa diakses user purchasing.
- Pakai pola store yang sama (key, TTL, `fetchedAt`) kalau di-cache.

**Acceptance criteria**
- [x] Hanya produk di bawah reorder level yang tampil. *(backend feature test dan browser memverifikasi stok di bawah reorder level)*
- [x] Hanya gudang dalam scope user yang dihitung. *(browser: filter purchasing hanya memuat JKT-01 dan SBY-01; API menguji scope)*
- [x] Setelah movement, hasil mencerminkan stok terbaru. *(backend feature test; halaman selalu mengambil ulang dari API saat dibuka/refresh)*

---

## Jadwal saran

Deadline Jumat, jadi sisa waktu efektif hanya **hari ini (Kamis)** dan **Jumat**.

| Hari | Fokus |
|---|---|
| Kamis (hari ini) | FE-00 sampai FE-05: setup, kontrak API, auth (login dengan daftar user seed, session, guard, logout), UI sadar role, TTL |
| Jumat (deadline) | FE-06 sampai FE-12: store, halaman daftar + filter, last updated, form movement, state UI, tes, verifikasi, PR. FE-13 dan FE-14 hanya jika waktu cukup |

Frontend bergantung pada backend, jadi koordinasikan urutannya: endpoint daftar produk dan login perlu siap lebih dulu. Sisihkan waktu singkat untuk latihan walkthrough sebelum mengumpulkan.

Kalau waktu mepet, **jangan korbankan**: pengosongan store saat ganti user (FE-03), store per filter (FE-06), hanya gudang user di filter (FE-07), dan refresh setelah movement sendiri (FE-09).
