export default defineNuxtRouteMiddleware((to, from) => {
  const { isLoggedIn } = useAuth()
  const toast = useToast()
  if (!isLoggedIn.value && to.path === '/') {
    const redirectPath = from.fullPath !== '/' ? from.fullPath : to.fullPath
    toast.error('请先登录')
    if (from.path === '/login') {
      return abortNavigation()
    }
    return navigateTo({
      path: '/login',
      query: {
        redirect: redirectPath,
      },
    })
  }
})
