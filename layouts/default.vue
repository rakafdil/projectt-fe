<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand">
        <strong>Multi-Warehouse Inventory</strong>
        <span class="muted">projectt-fe</span>
      </div>

      <nav v-if="auth.isLoggedIn" class="nav">
        <NuxtLink to="/" class="nav-link">Produk</NuxtLink>
        <NuxtLink v-if="auth.canViewLowStock" to="/low-stock" class="nav-link">Stok Rendah</NuxtLink>
      </nav>

      <div v-if="auth.isLoggedIn" class="user-box">
        <div class="user-meta">
          <span class="user-name">{{ auth.user?.name }}</span>
          <span class="badge">{{ auth.role }}</span>
        </div>
        <div class="warehouses muted">
          Gudang:
          <span v-if="auth.warehouses.length">
            {{ auth.warehouses.map((w) => w.code || w.name).join(', ') }}
          </span>
          <span v-else>(tidak ada)</span>
        </div>
        <button class="btn secondary" type="button" @click="onLogout">Logout</button>
      </div>
    </header>

    <main class="main">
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

<style scoped>
.app-shell { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #1f2937; background: #f6f7fb; min-height: 100vh; }
.topbar { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 14px 20px; background: #fff; border-bottom: 1px solid #e5e7eb; flex-wrap: wrap; }
.brand { display: flex; gap: 10px; align-items: baseline; }
.muted { color: #6b7280; font-size: 13px; }
.nav { display: flex; gap: 10px; }
.nav-link { color: #374151; text-decoration: none; padding: 6px 10px; border-radius: 6px; }
.nav-link.router-link-active { background: #eef2ff; color: #3730a3; }
.user-box { display: flex; gap: 12px; align-items: center; margin-left: auto; flex-wrap: wrap; }
.user-meta { display: flex; gap: 8px; align-items: center; }
.user-name { font-weight: 600; }
.badge { background: #e5e7eb; color: #111827; padding: 2px 8px; border-radius: 999px; font-size: 12px; text-transform: uppercase; }
.warehouses { max-width: 320px; }
.main { padding: 20px; max-width: 1280px; margin: 0 auto; }
.btn { border: 1px solid #d1d5db; background: #fff; padding: 8px 12px; border-radius: 8px; cursor: pointer; }
.btn:hover { background: #f9fafb; }
.btn.secondary { background: #fff; }
</style>
