export default defineNuxtRouteMiddleware(async () => {
  const auth = useAuthStore()
  const token = useCookie<string | null>('auth_token')

  if (token.value && !auth.user) {
    await auth.hydrate()
  }

  if (auth.user) {
    return navigateTo('/')
  }
})
