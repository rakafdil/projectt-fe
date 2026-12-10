// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@pinia/nuxt', '@pinia/colada-nuxt', '@pinia-orm/nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true }
})
