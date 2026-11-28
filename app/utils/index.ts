import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

// 切换模式
function toggleDarkMode() {
  const colorMode = useColorMode()
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}

/**
 * Credit to [@hooray](https://github.com/hooray)
 * @see https://github.com/vuejs/vitepress/pull/2347
 */
export function toggleDark(event: MouseEvent) {
  // @ts-expect-error experimental API
  const isAppearanceTransition = document.startViewTransition
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!isAppearanceTransition) {
    toggleDarkMode()
    return
  }

  const x = (100 * event.clientX) / innerWidth
  const y = (100 * event.clientY) / innerHeight
  const maxRadius = (
    100 * Math.hypot(
      Math.max(event.clientX, innerWidth - event.clientX),
      Math.max(event.clientY, innerHeight - event.clientY),
    )
  ) / (Math.hypot(innerWidth, innerHeight) / Math.SQRT2)

  document.documentElement.style.setProperty('--switch-x', `${x}%`)
  document.documentElement.style.setProperty('--switch-y', `${y}%`)
  document.documentElement.style.setProperty('--switch-r', `${maxRadius}%`)

  document.startViewTransition(async () => {
    toggleDarkMode()
    await nextTick()
  })
}

export function formatDate(d: string | Date, alwaysHasYear = true) {
  const date = dayjs(d)
  if (alwaysHasYear) {
    return date.format('YYYY-MM-DD')
  }
  else {
    if (date.year() === dayjs().year())
      return date.format('MM-DD')
    return date.format('YYYY-MM-DD')
  }
}

export function formatTime(d: string | Date) {
  if (!d)
    return ''
  const date = dayjs(d)
  return date.format('HH:mm:ss')
}
