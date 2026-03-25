<script setup lang="ts">
const isSuccess = ref(false)
const countdown = ref(3)

const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmNewPassword: '',
})

const { clearAuth } = useAuth()
const toast = useToast()
const { errors, isShaking, triggerShake, clearErrors, setError } = useFormHelper(form)

async function handleChangePassword() {
  // 重置错误状态
  clearErrors()
  let hasError = false

  // 简单校验逻辑
  if (!form.oldPassword) {
    setError('oldPassword', '请输入旧密码')
    hasError = true
  }
  if (form.oldPassword && form.oldPassword.length < 6) {
    setError('oldPassword', '旧密码格式不正确')
    hasError = true
  }
  if (!form.newPassword) {
    setError('newPassword', '请输入新密码')
    hasError = true
  }
  if (form.newPassword && form.newPassword.length < 6) {
    setError('newPassword', '新密码格式不正确')
    hasError = true
  }
  if (!form.confirmNewPassword) {
    setError('confirmNewPassword', '请输入确认新密码')
    hasError = true
  }
  if (form.newPassword !== form.confirmNewPassword) {
    setError('confirmNewPassword', '两次输入的新密码不一致')
    hasError = true
  }

  // 如果有错，触发抖动并停止提交
  if (hasError) {
    return triggerShake()
  }

  // 正常修改密码逻辑
  const toastId = toast.loading('修改密码请求提交中...')
  // 发起注册请求
  try {
    const data = await $fetch('/api/auth/password', {
      method: 'PATCH',
      body: {
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      },
    })
    // 修改成功：后端应返回 { status: 201, success: true }
    if (data.success) {
      toast.remove(toastId)
      toast.success('修改成功，即将重新登录')
      clearAuth() // 将Cookie清空

      // 切换到成功状态
      isSuccess.value = true
      // 开启倒计时
      const timer = setInterval(async () => {
        countdown.value--
        if (countdown.value <= 0) {
          clearInterval(timer)
          await navigateTo('/login')
        }
      }, 1000)
    }
  }
  catch (err: any) {
    // 处理后端错误
    toast.remove(toastId)
    toast.error(err.data?.message || '出错了，请稍后再试')
    console.error(err.data?.message)
  }
}
</script>

<template>
  <div flex flex-col items-center justify-center py-20 px-6 :class="{ 'animate-shake': isShaking }">
    <div v-if="isSuccess" key="success" flex flex-col items-center text-center py-10>
      <div i-ri-check-fill text-6xl mb-6 animate-bounce-in />
      <h1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white>
        密码修改成功
      </h1>
      <p text-sm text-gray-500 mt-3>
        请使用新密码重新登录
      </p>
      <div mt-10 flex flex-col items-center gap-4>
        <div text-sm font-mono px-3 py-1 opacity-90>
          {{ countdown }} 秒后自动跳转至登录页
        </div>
        <NuxtLink to="/login" text-link text-sm>
          如未跳转，请点击此处进行跳转
        </NuxtLink>
      </div>
    </div>
    <div v-else>
      <header w-full max-w-xs mb-14 text-center>
        <h1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white>
          修改密码
        </h1>
      </header>

      <form w-full max-w-xs flex flex-col gap-6 @submit.prevent="handleChangePassword">
        <div flex flex-col gap-1.5>
          <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>旧密码</label>
          <input
            v-model="form.oldPassword"
            type="password"
            placeholder="你的当前密码"
            tabindex="1"
            form-item
            :class="{ '!border-red-500 !focus:border-red-500': errors.oldPassword }"
          >
          <Transition name="fade-slide">
            <span v-if="errors.oldPassword" text-xs text-red-500 ml-1 mt-0.5>{{ errors.oldPassword }}</span>
          </Transition>
        </div>

        <div flex flex-col gap-1.5>
          <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>新密码</label>
          <input
            v-model="form.newPassword"
            type="password"
            placeholder="输入新密码"
            tabindex="2"
            form-item
            :class="{ '!border-red-500 !focus:border-red-500': errors.newPassword }"
          >
          <Transition name="fade-slide">
            <span v-if="errors.newPassword" text-xs text-red-500 ml-1 mt-0.5>{{ errors.newPassword }}</span>
          </Transition>
        </div>

        <div flex flex-col gap-1.5>
          <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>确认新密码</label>
          <input
            v-model="form.confirmNewPassword"
            type="password"
            placeholder="再次输入以确认"
            tabindex="3"
            form-item
            :class="{ '!border-red-500 !focus:border-red-500': errors.confirmNewPassword }"
          >
          <Transition name="fade-slide">
            <span v-if="errors.confirmNewPassword" text-xs text-red-500 ml-1 mt-0.5>{{ errors.confirmNewPassword }}</span>
          </Transition>
        </div>

        <div mt-10 flex flex-col items-center>
          <button
            type="submit"
            form-round-button
          >
            <span font-bold tracking-wide>提交</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
