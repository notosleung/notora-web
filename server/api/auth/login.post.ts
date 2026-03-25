import { eq } from 'drizzle-orm'
import { z } from 'zod'

const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const result = loginSchema.safeParse(body)

  if (!result.success) {
    throw createError({ statusCode: 400, message: result.error?.issues[0]?.message })
  }

  const { username, password } = result.data
  const db = useDb()

  // 查找用户
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)

  // 验证：用户不存在或密码错误（为了安全，统一报错话术）
  if (!user || !verifyPassword(password, user.password)) {
    throw createError({
      statusCode: 401,
      message: '用户名或密码错误',
    })
  }

  // 签发 JWT 令牌并存入 HttpOnly Cookie
  await createSession(user, event)
  // const secret = new TextEncoder().encode(config.jwtSecret)
  // const token = await new SignJWT({ sub: String(user.id) })
  //   .setProtectedHeader({ alg: 'HS256' }) // 使用 HS256 算法
  //   .setIssuedAt()
  //   .setExpirationTime('72h') // 令牌 3 天内有效
  //   .sign(secret)

  // // 4. 将令牌存入 HttpOnly Cookie
  // setCookie(event, 'notora_auth_token', token, {
  //   path: '/', // 确保全站可用
  //   httpOnly: true, // 关键：JS 脚本无法读取，防御 XSS 攻击
  //   secure: process.env.NODE_ENV === 'production', // 仅在 HTTPS 下传输（生产环境）
  //   sameSite: 'lax', // 防御 CSRF 攻击
  //   maxAge: 60 * 60 * 24 * 3, // 3 天有效（秒）
  // })

  return {
    id: user.id,
    username: user.username,
  }
})
