export default defineNuxtRouteMiddleware((to) => {
  const allowedRoles = to.meta.roles
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) return

  const role = useAuthStore().role
  if (!role || !allowedRoles.includes(role)) {
    return navigateTo('/')
  }
})
