import process from 'node:process'

export default defineEventHandler((event) => {
  // 1. 删除名为 notora_auth_token 的 Cookie
  deleteCookie(event, 'notora_auth_token', {
    // 建议传入与 setCookie 时一致的路径配置
    path: '/',
    // 如果生产环境开启了 secure，这里最好也保持一致
    secure: process.env.NODE_ENV === 'production',
  })

  // 2. 返回成功状态
  return {
    success: true,
    message: '已安全退出登录',
  }
})
