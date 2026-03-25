<script setup lang="ts">
import ForgetPassword from '~/components/ForgetPassword.vue'

const route = useRoute()
const { setAuth } = useAuth()
const toast = useToast()

const form = reactive({
  username: '',
  password: '',
})

const { errors, isShaking, triggerShake, clearErrors, setError } = useFormHelper(form)

async function handleLogin() {
  // 重置错误状态
  clearErrors()
  let hasError = false
  // 简单校验逻辑
  if (!form.username) {
    setError('username', '请输入用户名')
    hasError = true
  }
  if (!form.password) {
    setError('password', '请输入密码')
    hasError = true
  }
  if (form.password && form.password.length < 6) {
    setError('password', '密码格式有误')
    hasError = true
  }

  // 如果有错，触发抖动并停止提交
  if (hasError) {
    return triggerShake()
  }
  // 正常登录逻辑
  console.log('Notora 登录:', form.username)
  const toastId = toast.loading('正在登录...')
  // 发起注册请求
  try {
    const loginUser = await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        username: form.username,
        password: form.password, // 后端会自行进行 Bcrypt 加密
      },
    })
    // 注册成功：后端应返回 { id: number, username: string }
    if (loginUser) {
      toast.remove(toastId)
      toast.success(`欢迎回来，${loginUser.username}`)
      // 将用户信息存入 Cookie 和 State
      setAuth(loginUser)
      // 有重定向时优先重定向
      const redirectPath = (route.query.redirect as string) || '/'
      // 登录后要replace，以免登录后在浏览器点击返回能回到登录页（虽然有中间件处理，但也要严格）
      await navigateTo(redirectPath, { replace: true })
    }
  }
  catch (err: any) {
    // 处理后端错误（如 409 用户名已存在）
    toast.remove(toastId)
    triggerShake()
    // 根据后端返回状态精准报错
    if (err.status === 401) {
      setError('password', '密码不正确')
      toast.error('用户名或密码不正确')
    }
    else if (err.status === 404) {
      setError('username', '找不到该用户')
      toast.error('找不到该用户')
    }
    else {
      toast.error('登录出现问题，请重试')
    }
  }
}

definePageMeta({ layout: 'default', middleware: 'guest' })
</script>

<template>
  <div flex flex-col items-center justify-center py-20 px-6 :class="{ 'animate-shake': isShaking }">
    <header w-full max-w-xs mb-14 text-center>
      <h1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white>
        欢迎！
      </h1>
      <p text-sm text-gray-500 mt-3>
        进入你的灵感捕捉之旅。
      </p>
    </header>

    <form w-full max-w-xs flex flex-col gap-6 @submit.prevent="handleLogin">
      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>用户名</label>
        <input
          v-model="form.username"
          type="text"
          placeholder="输入用户名"
          tabindex="1"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.username }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.username" text-xs text-red-500 ml-1 mt-0.5>{{ errors.username }}</span>
        </Transition>
      </div>

      <div flex flex-col gap-1.5>
        <div flex justify-between items-center px-1>
          <label text-sm font-medium text-gray-700 dark:text-gray-300>密码</label>
          <ForgetPassword />
        </div>
        <input
          v-model="form.password"
          type="password"
          placeholder="输入密码"
          tabindex="2"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.password }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.password" text-xs text-red-500 ml-1 mt-0.5>{{ errors.password }}</span>
        </Transition>
      </div>

      <div mt-10 flex flex-col items-center>
        <button type="submit" form-round-button>
          <div i-ri-login-box-line />
          <span font-bold tracking-wide>立即登录</span>
        </button>

        <p mt-10 text-center text-sm text-gray-400>
          还没有账号？
          <NuxtLink to="/register" text-link>
            快速注册
          </NuxtLink>
        </p>
      </div>
    </form>
  </div>
</template>
