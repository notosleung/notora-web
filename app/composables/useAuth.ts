import type { User } from '~/types'

export function useAuth() {
  // Cookie 存储对象（Nuxt 会自动进行 JSON 序列化）
  const userCookie = useCookie<User | null>('notora_user_session', {
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })

  // 全局user
  const user = useState<User | null>('user', () => userCookie.value)

  const toast = useToast()

  // 设置本地auth
  const setAuth = (userData: User) => {
    user.value = userData
    userCookie.value = userData
  }

  // 清除本地 auth
  const clearAuth = () => {
    user.value = null
    userCookie.value = null
  }

  const logout = async () => {
    // 开启 Loading，给用户即时反馈
    const loadingId = toast.loading('正在登出...')

    try {
      // 调用登出接口
      // 使用 $fetch 发送 POST 请求（通常登出用 POST 更安全，防止预取攻击）
      await $fetch('/api/auth/logout', {
        method: 'POST',
      })

      // 模拟一小段延迟，让 UI 动效更平滑
      await new Promise(resolve => setTimeout(resolve, 400))

      // 4. 清理前端所有的痕迹
      clearAuth()

      toast.remove(loadingId)
      toast.success('已安全登出')

      // 彻底重定向到登录页
      // 使用 navigateTo 并设置 replace: true，防止用户点浏览器后退又回到主页
      await navigateTo('/login', { replace: true })
    }
    catch (err: any) {
      // 容错处理：即使后端接口报错（比如网络断了），前端也应该强制退出
      console.error('登出失败:', err)

      user.value = null
      userCookie.value = null
      toast.remove(loadingId)
      toast.info('本地会话已清除，但未从服务器安全登出')

      await navigateTo('/login', { replace: true })
    }
  }

  const isLoggedIn = computed(() => !!user.value)

  return {
    user,
    isLoggedIn,
    setAuth,
    clearAuth,
    logout,
  }
}
