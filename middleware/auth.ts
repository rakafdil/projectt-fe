export default defineNuxtRouteMiddleware(async () => {
  const auth = useAuthStore()
  const token = useCookie<string | null>('auth_token')

  // Tidak ada token sama sekali -> ke login.
  if (!token.value) {
    if (auth.user) auth.clearSession()
    return navigateTo('/login')
  }

  // Ada token tapi user belum di-hydrate (mis. setelah refresh halaman).
  if (!auth.user) {
    await auth.hydrate()
  }

  if (!auth.user) {
    return navigateTo('/login')
  }
})
