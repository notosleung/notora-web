<script setup lang="ts">
const isSuccess = ref(false)
const countdown = ref(3)

const step = ref(1) // 1: 用户名, 2: 密保问题, 3: 重置密码

const form = reactive({
  username: '',
  question: '',
  answer: '',
  newPassword: '',
  confirmPassword: '',
})

const { clearAuth } = useAuth()
const toast = useToast()
// 处理表单错误
const { errors, isShaking, triggerShake, clearErrors, setError } = useFormHelper(form)

// 第一步：获取问题
async function handleNextStep() {
  // 重置错误状态
  clearErrors()
  let hasError = false

  if (!form.username) {
    setError('username', '请输入用户名')
    hasError = true
  }
  // 如果有错，触发抖动并停止提交
  if (hasError) {
    return triggerShake()
  }

  const toastId = toast.loading('验证中...')

  try {
    const res: any = await $fetch('/api/auth/question', {
      method: 'POST',
      body: { username: form.username },
    })
    form.question = res.question
    step.value = 2
    toast.remove(toastId)
    toast.success('验证通过')
  }
  catch (err: any) {
    setError('username', err.data?.message || '未找到该用户')
    triggerShake()
    toast.remove(toastId)
  }
}

// 第二步：重置密码
async function handleReset() {
  // 重置错误状态
  clearErrors()
  let hasError = false

  if (!form.answer) {
    setError('answer', '请输入密保问题答案')
    hasError = true
  }
  if (form.newPassword.length < 6) {
    setError('newPassword', '密码长度至少为 6 位')
    hasError = true
  }
  if (form.newPassword !== form.confirmPassword) {
    setError('confirmPassword', '两次输入的密码不一致')
    hasError = true
  }
  // 如果有错，触发抖动并停止提交
  if (hasError) {
    return triggerShake()
  }

  const toastId = toast.loading('提交中...')

  try {
    await $fetch('/api/auth/password-reset', {
      method: 'POST',
      body: {
        username: form.username,
        answer: form.answer,
        newPassword: form.newPassword,
      },
    })

    toast.remove(toastId)
    toast.success('验证通过，即将跳转至登录')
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
  catch (err: any) {
    setError('answer', err.data?.message || '验证失败，请重试')
    triggerShake()
    toast.remove(toastId)
  }
}

definePageMeta({ layout: 'default', middleware: 'guest' })
</script>

<template>
  <div flex flex-col items-center justify-center py-20 px-6 :class="{ 'animate-shake': isShaking }">
    <div v-if="isSuccess" key="success" flex flex-col items-center text-center py-10>
      <div i-ri-check-fill text-6xl mb-6 animate-bounce-in />
      <h1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white>
        密码重置成功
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
          找回密码
        </h1>
        <p text-sm text-gray-500 mt-3>
          {{ step === 1 ? '别担心，我们这就帮你找回来。' : '验证你的密保问题以继续。' }}
        </p>
      </header>

      <div w-full max-w-xs>
        <Transition name="fade-slide" mode="out-in">
          <div v-if="step === 1" :key="1" flex flex-col gap-6>
            <div flex flex-col gap-1.5>
              <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>用户名</label>
              <input
                v-model="form.username"
                type="text"
                placeholder="注册时的用户名"
                form-item
                :class="{ '!border-red-500 !focus:border-red-500': errors.username }"
                @keyup.enter="handleNextStep"
              >
              <Transition name="fade-slide">
                <span v-if="errors.username" text-xs text-red-500 ml-1 mt-0.5>{{ errors.username }}</span>
              </Transition>
            </div>

            <div mt-6 flex flex-col items-center>
              <button form-round-button @click="handleNextStep">
                <div i-ri-arrow-right-line />
                <span font-bold tracking-wide>下一步</span>
              </button>
            </div>
          </div>

          <div v-else :key="2" flex flex-col gap-6>
            <div class="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-dashed border-gray-200 dark:border-white/10">
              <label class="block text-sm text-gray-500 uppercase opacity-60 mb-2 tracking-widest">你的密保问题</label>
              <p text-sm font-medium text-gray-900 dark:text-white>
                {{ form.question }}
              </p>
            </div>

            <div flex flex-col gap-1.5>
              <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>答案</label>
              <input
                v-model="form.answer"
                type="text"
                placeholder="输入预设的答案"
                form-item
                :class="{ '!border-red-500 !focus:border-red-500': errors.answer }"
              >
              <Transition name="fade-slide">
                <span v-if="errors.answer" text-xs text-red-500 ml-1 mt-0.5>{{ errors.answer }}</span>
              </Transition>
            </div>

            <div flex flex-col gap-1.5>
              <label text-sm font-medium text-gray-700 dark:text-gray-300 ml-1>新密码</label>
              <input
                v-model="form.newPassword"
                type="password"
                placeholder="设置新密码"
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

            <div mt-6 flex flex-col items-center>
              <button form-round-button @click="handleReset">
                <div i-ri-checkbox-circle-line />
                <span font-bold tracking-wide>提交修改</span>
              </button>
            </div>
          </div>
        </Transition>

        <p mt-10 text-center text-sm text-gray-400>
          想起密码了？
          <NuxtLink to="/login" text-link>
            返回登录
          </NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
