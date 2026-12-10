<template>
  <div class="login-page">
    <div class="card">
      <h1>Login</h1>
      <p class="muted">
        Pilih salah satu user seed di bawah, lalu masukkan password. (Daftar ini hanya untuk tes/dev.)
      </p>

      <div class="seed-list">
        <button
          v-for="u in seedUsers"
          :key="u.email"
          type="button"
          class="seed-item"
          :class="{ active: form.email === u.email }"
          @click="selectUser(u)"
        >
          <div class="seed-top">
            <strong>{{ u.name }}</strong>
            <span class="badge">{{ u.role }}</span>
          </div>
          <div class="muted">{{ u.email }}</div>
          <div class="muted">Gudang: {{ u.warehouses.join(', ') }}</div>
        </button>
      </div>

      <form class="form" @submit.prevent="onSubmit">
        <label class="field">
          <span>Email</span>
          <input v-model="form.email" type="email" required placeholder="pilih user atau ketik email" />
        </label>

        <label class="field">
          <span>Password</span>
          <input v-model="form.password" type="password" required placeholder="masukkan password seed" />
        </label>

        <p v-if="error" class="error">{{ error }}</p>

        <button class="btn primary" type="submit" :disabled="auth.loading">
          {{ auth.loading ? 'Memproses...' : 'Login' }}
        </button>
      </form>

      <p class="muted small">
        Catatan: daftar user seed ditampilkan untuk kemudahan pengujian role/scope. Jangan gunakan pola ini di produksi.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/apiError'

definePageMeta({
  layout: 'default',
  middleware: 'guest',
})

const auth = useAuthStore()

/**
 * Daftar user seed (fixture tes/dev) agar penguji bisa pilih role/scope dengan cepat.
 * Tidak mengandung password/kredensial rahasia.
 */
const seedUsers = [
  { name: 'Manager All Regions', email: 'manager.all@example.test', role: 'manager', warehouses: ['JKT-01', 'SBY-01', 'BDG-01', 'MDN-01'] },
  { name: 'Manager Jakarta', email: 'manager.jkt@example.test', role: 'manager', warehouses: ['JKT-01'] },
  { name: 'Staff Jakarta', email: 'staff.jkt@example.test', role: 'staff', warehouses: ['JKT-01'] },
  { name: 'Staff Surabaya', email: 'staff.sby@example.test', role: 'staff', warehouses: ['SBY-01'] },
  { name: 'Purchasing Officer', email: 'purchasing@example.test', role: 'purchasing', warehouses: ['JKT-01', 'SBY-01'] },
  { name: 'Internal Auditor', email: 'auditor@example.test', role: 'auditor', warehouses: ['JKT-01', 'SBY-01', 'BDG-01', 'MDN-01'] },
] as const

const form = reactive({
  email: '',
  password: '',
})
const error = ref('')

function selectUser(u: { email: string }) {
  form.email = u.email
  error.value = ''
}

async function onSubmit() {
  error.value = ''
  try {
    await auth.login(form.email, form.password)
    await navigateTo('/')
  } catch (err) {
    error.value = getApiErrorMessage(err, 'Login gagal. Periksa email/password.')
  }
}
</script>

<style scoped>
.login-page { display: flex; justify-content: center; padding: 24px 0; }
.card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; max-width: 860px; width: 100%; }
h1 { margin: 0 0 8px; }
.muted { color: #6b7280; font-size: 14px; }
.small { font-size: 12px; margin-top: 16px; }
.seed-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin: 16px 0; }
.seed-item { text-align: left; border: 1px solid #d1d5db; background: #fafafa; padding: 12px; border-radius: 10px; cursor: pointer; }
.seed-item:hover { border-color: #818cf8; background: #f5f7ff; }
.seed-item.active { border-color: #4f46e5; background: #eef2ff; }
.seed-top { display: flex; justify-content: space-between; gap: 8px; align-items: center; margin-bottom: 4px; }
.badge { background: #e5e7eb; color: #111827; padding: 2px 8px; border-radius: 999px; font-size: 11px; text-transform: uppercase; }
.form { display: grid; gap: 12px; max-width: 420px; }
.field { display: grid; gap: 4px; font-size: 14px; }
input { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px 12px; font-size: 14px; }
.btn { border: 1px solid #4f46e5; background: #4f46e5; color: #fff; padding: 10px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.error { color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 8px 10px; border-radius: 8px; font-size: 14px; }
</style>
