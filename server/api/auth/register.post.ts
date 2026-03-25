import { z } from 'zod'

// 1. 定义“安检标准” (Zod Schema)
const registerSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(20, '用户名太长了'),
  password: z.string().min(6, '密码至少6个字符'),
  securityQuestion: z.string().min(2, '请选择或输入密保问题'),
  securityAnswer: z.string().min(1, '请输入密保答案'),
})

export default defineEventHandler(async (event) => {
  // 2. 获取前端传来的 JSON 数据
  const body = await readBody(event)

  // 3. 开始安检
  const result = registerSchema.safeParse(body)
  if (!result.success) {
    // 如果校验失败，直接返回 400 错误和具体的错误信息
    throw createError({
      statusCode: 400,
      message: result.error?.issues[0]?.message ?? '输入数据格式错误',
    })
  }

  const { username, password, securityQuestion, securityAnswer } = result.data
  const db = useDb()

  // 4. 密码脱敏：使用封装的hashPassword进行哈希加密
  const hashedPassword = hashPassword(password)
  const hashedAnswer = hashPassword(securityAnswer)

  try {
    // 5. 写入数据库
    // 注意：我们在 schema.ts 里定义了 users 表的 username 是 unique 的
    const insertedUsers = await db.insert(users).values({
      username,
      password: hashedPassword,
      securityQuestion,
      securityAnswer: hashedAnswer,
    }).returning({
      id: users.id,
      username: users.username,
    })

    const newUser = insertedUsers[0]

    if (!newUser) {
      throw createError({ statusCode: 400, message: '注册失败，请重试' })
    }

    // 签发 JWT 令牌并存入 HttpOnly Cookie
    newUser && await createSession(newUser, event)
    // // 签发 JWT 令牌
    // const secret = new TextEncoder().encode(config.jwtSecret)
    // const token = await new SignJWT({ sub: String(newUser?.id) })
    //   .setProtectedHeader({ alg: 'HS256' }) // 使用 HS256 算法
    //   .setIssuedAt()
    //   .setExpirationTime('72h') // 令牌 3 天内有效
    //   .sign(secret)

    // // 将令牌存入 HttpOnly Cookie
    // setCookie(event, 'notora_auth_token', token, {
    //   path: '/', // 确保全站可用
    //   httpOnly: true, // 关键：JS 脚本无法读取，防御 XSS 攻击
    //   secure: process.env.NODE_ENV === 'production', // 仅在 HTTPS 下传输（生产环境）
    //   sameSite: 'lax', // 防御 CSRF 攻击
    //   maxAge: 60 * 60 * 24 * 3, // 3 天有效（秒）
    // })

    return {
      id: newUser.id,
      username: newUser.username,
    }
  }
  catch (error: any) {
    // 6. 异常处理：通常是用户名已存在（数据库唯一索引冲突）
    if (error.code === '23505') { // PostgreSQL 的唯一约束冲突错误码
      throw createError({
        statusCode: 409,
        message: '该用户名已被占用',
      })
    }

    throw createError({
      statusCode: 500,
      message: '服务器开小差了，请稍后再试',
    })
  }
})
