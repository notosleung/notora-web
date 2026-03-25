export function useFormHelper<T extends Record<string, any>>(initialForm: T) {
  // 1. 初始化错误对象（结构与 form 一致）
  const errors = reactive(
    Object.keys(initialForm).reduce((acc, key) => {
      acc[key] = ''
      return acc
    }, {} as Record<string, string>),
  )

  const isShaking = ref(false)

  // 2. 触发抖动
  const triggerShake = () => {
    isShaking.value = true
    setTimeout(() => (isShaking.value = false), 500)
  }

  // 3. 清除所有错误
  const clearErrors = () => {
    Object.keys(errors).forEach(key => (errors[key] = ''))
  }

  // 4. 设置单个错误
  const setError = (field: keyof T, message: string) => {
    errors[field as string] = message
  }

  return {
    errors,
    isShaking,
    triggerShake,
    clearErrors,
    setError,
  }
}
