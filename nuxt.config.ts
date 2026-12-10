// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@pinia/nuxt', '@pinia/colada-nuxt', '@pinia-orm/nuxt', '@nuxtjs/tailwindcss'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    public: {
      // Base URL backend API (Laravel). Override via NUXT_PUBLIC_API_BASE di .env
      apiBase: 'http://localhost:8000',
      // TTL cache daftar produk di sisi FE (detik). Harus selaras dengan backend.
      listCacheTtlSeconds: 120,
    },
  },
})
