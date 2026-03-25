export function useGreeting() {
  const hour = new Date().getHours()

  if (hour < 6 || hour >= 22)
    return '夜深了，注意休息'
  if (hour < 9)
    return '早上好'
  if (hour < 12)
    return '上午好'
  if (hour < 14)
    return '中午好'
  if (hour < 17)
    return '下午好'
  if (hour < 19)
    return '傍晚好'
  return '晚上好'
}
