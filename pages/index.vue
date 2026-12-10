<template>
  <div>
    <h1>Daftar Produk</h1>
    <p class="muted">Memuat halaman produk...</p>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'auth',
})
</script>

<style scoped>
.muted { color: #6b7280; }
</style>
