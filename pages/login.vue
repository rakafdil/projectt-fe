<template>
  <div class="flex justify-center py-6">
    <div class="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 class="text-2xl font-bold text-slate-900">Login</h1>
      <p class="mt-2 text-sm text-slate-500">
        Pilih salah satu user seed di bawah, lalu masukkan password. (Daftar ini hanya untuk tes/dev.)
      </p>

      <div class="my-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="u in seedUsers"
          :key="u.email"
          type="button"
          class="rounded-xl border p-3 text-left transition"
          :class="
            form.email === u.email
              ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600/20'
              : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/50'
          "
          @click="selectUser(u)"
        >
          <div class="mb-1 flex items-center justify-between gap-2">
            <strong class="text-sm text-slate-900">{{ u.name }}</strong>
            <span class="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-900">
              {{ u.role }}
            </span>
          </div>
          <div class="text-xs text-slate-500">{{ u.email }}</div>
          <div class="mt-0.5 text-xs text-slate-500">Gudang: {{ u.warehouses.join(', ') }}</div>
        </button>
      </div>

      <form class="grid max-w-md gap-3" @submit.prevent="onSubmit">
        <label class="grid gap-1 text-sm">
          <span class="font-medium text-slate-700">Email</span>
          <input
            v-model="form.email"
            type="email"
            required
            placeholder="pilih user atau ketik email"
            class="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </label>

        <label class="grid gap-1 text-sm">
          <span class="font-medium text-slate-700">Password</span>
          <input
            v-model="form.password"
            type="password"
            required
            placeholder="masukkan password seed"
            class="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </label>

        <p
          v-if="error"
          class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {{ error }}
        </p>

        <button
          class="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="auth.loading"
        >
          {{ auth.loading ? 'Memproses...' : 'Login' }}
        </button>
      </form>

      <p class="mt-4 text-xs text-slate-500">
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
