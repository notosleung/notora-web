// app/composables/useToast.ts
interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info' | 'loading' // 增加 loading 类型
}

export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  const remove = (id: number) => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  // 核心：增加 duration 参数，默认 null 表示不自动移除
  const addToast = (message: string, type: Toast['type'] = 'success', duration: number | null = 3000) => {
    const id = Date.now()
    toasts.value.push({ id, message, type })

    if (duration) {
      setTimeout(remove, duration, id)
    }

    return id // 返回 ID 供外部调用 remove
  }

  return {
    toasts,
    remove,
    // 快捷方法
    success: (msg: string, dur = 3000) => addToast(msg, 'success', dur),
    error: (msg: string, dur = 3000) => addToast(msg, 'error', dur),
    info: (msg: string, dur = 3000) => addToast(msg, 'info', dur),
    // 这种模式下，loading 通常不需要自动消失
    loading: (msg: string) => addToast(msg, 'loading', null),
  }
}
