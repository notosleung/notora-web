import process from 'node:process'
import { jwtVerify } from 'jose'

export default defineEventHandler(async (event) => {
  // 1. 过滤：只对 /api 开头的请求进行身份解析
  // 我们不希望它拦截静态资源或页面请求
  if (!event.path.startsWith('/api'))
    return

  // 2. 排除掉不需要登录的接口（比如注册和登录）
  const publicPaths = ['/api/auth/login', '/api/auth/register']
  if (publicPaths.includes(event.path))
    return

  const token = getCookie(event, 'notora_auth_token')
  if (!token)
    return

  try {
    const config = useRuntimeConfig(event)
    const secret = new TextEncoder().encode(config.jwtSecret)

    // 3. 校验 JWT
    const { payload } = await jwtVerify(token, secret)

    // 4. 【核心操作】将解析出的 userId 存入 event.context
    // event.context 是一个在当前请求生命周期内共享的“储物柜”
    event.context.auth = {
      userId: Number(payload.sub),
    }
  }
  catch {
    // 如果 Token 失效，这里可以不做强制报错（让具体的接口决定是否拦截）
    // 或者可以 deleteCookie(event, 'notora_auth_token')
    deleteCookie(event, 'notora_auth_token', {
      path: '/',
      secure: process.env.NODE_ENV === 'production',
    })
  }
})
