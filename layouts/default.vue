<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-800">
    <header class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3.5">
      <div class="flex items-baseline gap-2.5">
        <strong class="text-base font-bold text-slate-900">Multi-Warehouse Inventory</strong>
        <span class="text-xs text-slate-500">projectt-fe</span>
      </div>

      <nav v-if="auth.isLoggedIn" class="flex items-center gap-2">
        <NuxtLink
          to="/"
          class="rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          active-class="bg-indigo-50 text-indigo-800"
        >
          Produk
        </NuxtLink>
        <NuxtLink
          v-if="auth.canViewLowStock"
          to="/low-stock"
          class="rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          active-class="bg-indigo-50 text-indigo-800"
        >
          Stok Rendah
        </NuxtLink>
        <NuxtLink
          v-if="auth.canViewMovements"
          to="/movement-history"
          class="rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          active-class="bg-indigo-50 text-indigo-800"
        >
          Riwayat Movement
        </NuxtLink>
      </nav>

      <div v-if="auth.isLoggedIn" class="ml-auto flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2">
          <span class="text-sm font-semibold text-slate-900">{{ auth.user?.name }}</span>
          <span class="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium uppercase text-slate-900">
            {{ auth.role }}
          </span>
        </div>
        <div class="max-w-xs truncate text-xs text-slate-500">
          Gudang:
          <span v-if="auth.warehouses.length">
            {{ auth.warehouses.map((w) => w.code || w.name).join(', ') }}
          </span>
          <span v-else>(tidak ada)</span>
        </div>
        <button
          class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          type="button"
          @click="onLogout"
        >
          Logout
        </button>
      </div>
    </header>

    <main class="mx-auto max-w-7xl p-5">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore()

async function onLogout() {
  await auth.logout()
  await navigateTo('/login')
}
</script>
