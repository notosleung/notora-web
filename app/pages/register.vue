<script setup lang="ts">
const { setAuth } = useAuth()
const toast = useToast()
// form对象，也是注册接口的请求体
const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  securityQuestion: '',
  securityAnswer: '',
})
// 处理表单错误
const { errors, isShaking, triggerShake, clearErrors, setError } = useFormHelper(form)

async function handleRegister() {
  // 重置错误状态
  clearErrors()
  let hasError = false

  // 简单校验逻辑
  if (!form.username) {
    setError('username', '请输入用户名')
    hasError = true
  }
  if (form.password.length < 6) {
    setError('password', '密码长度至少为 6 位')
    hasError = true
  }
  if (!form.confirmPassword) {
    setError('confirmPassword', '请输入确认密码')
    hasError = true
  }
  if (form.password !== form.confirmPassword) {
    setError('confirmPassword', '两次输入的密码不一致')
    hasError = true
  }
  if (!form.securityQuestion) {
    setError('securityQuestion', '请输入密保问题')
    hasError = true
  }
  if (form.securityAnswer.length < 1) {
    setError('securityAnswer', '密保答案长度至少为 1 位')
    hasError = true
  }

  // 如果有错，触发抖动并停止提交
  if (hasError) {
    return triggerShake()
  }

  // 正常注册逻辑
  const toastId = toast.loading('注册提交中...')
  // 发起注册请求
  try {
    const registerUser = await $fetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: form.username,
        password: form.password,
        securityQuestion: form.securityQuestion,
        securityAnswer: form.securityAnswer,
      },
    })
    // 注册成功：后端应返回 { id: number, username: string }
    if (registerUser) {
      toast.remove(toastId)
      toast.success('注册成功，欢迎进入Notora')
      setAuth(registerUser) // 将用户信息存入 Cookie 和 State
      await navigateTo('/') // 跳转至主页
    }
  }
  catch (err: any) {
    // 处理后端错误（如 409 用户名已存在）
    toast.remove(toastId)
    triggerShake()
    if (err.status === 409) {
      setError('username', '这个名字被别人抢先了')
      toast.error('这个名字被别人抢先了')
    }
    else {
      setError('username', err.data?.message || '注册出错了，请稍后再试')
      toast.error(err.data?.message || '注册出错了，请稍后再试')
    }
  }
}

definePageMeta({ layout: 'default', middleware: 'guest' })
</script>

<template>
  <div flex flex-col items-center justify-center py-20 px-6 :class="{ 'animate-shake': isShaking }">
    <header w-full max-w-xs mb-14 text-center>
      <h1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white>
        加入 Notora
      </h1>
      <p text-sm text-gray-500 mt-3>
        只需几秒，开启极简写作之旅。
      </p>
    </header>

    <form w-full max-w-xs flex flex-col gap-6 @submit.prevent="handleRegister">
      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>设置用户名</label>
        <input
          v-model="form.username"
          type="text"
          placeholder="起个昵称吧"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.username }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.username" text-xs text-red-500 ml-1 mt-0.5>{{ errors.username }}</span>
        </Transition>
      </div>

      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>设置密码</label>
        <input
          v-model="form.password"
          type="password"
          placeholder="至少 6 位字符"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.password }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.password" text-xs text-red-500 ml-1 mt-0.5>{{ errors.password }}</span>
        </Transition>
      </div>

      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>确认密码</label>
        <input
          v-model="form.confirmPassword"
          type="password"
          placeholder="再次输入以确认"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.confirmPassword }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.confirmPassword" text-xs text-red-500 ml-1 mt-0.5>{{ errors.confirmPassword }}</span>
        </Transition>
      </div>

      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>设置密保问题</label>
        <input
          v-model="form.securityQuestion"
          type="text"
          placeholder="密保问题"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.securityQuestion }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.securityQuestion" text-xs text-red-500 ml-1 mt-0.5>{{ errors.securityQuestion }}</span>
        </Transition>
      </div>

      <div flex flex-col gap-1.5>
        <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>设置密保答案</label>
        <input
          v-model="form.securityAnswer"
          type="text"
          placeholder="长度至少为 1"
          form-item
          :class="{ '!border-red-500 !focus:border-red-500': errors.securityAnswer }"
        >
        <Transition name="fade-slide">
          <span v-if="errors.securityAnswer" text-xs text-red-500 ml-1 mt-0.5>{{ errors.securityAnswer }}</span>
        </Transition>
      </div>

      <div mt-5 flex flex-col items-center>
        <button type="submit" form-round-button>
          <div i-ri-user-5-line />
          <span font-bold tracking-wide>注册并登录</span>
        </button>

        <p mt-10 text-center text-sm text-gray-400 tracking-wide>
          已有账号？
          <NuxtLink to="/login" text-link>
            去登录
          </NuxtLink>
        </p>
      </div>
    </form>
  </div>
</template>

<style scoped>

</style>
