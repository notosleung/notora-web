import { eq } from 'drizzle-orm'
import { z } from 'zod'

const questionSchema = z.object({
  username: z.string().min(1, '请输入用户名'),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const result = questionSchema.safeParse(body)

  if (!result.success) {
    throw createError({ statusCode: 400, message: result.error?.issues[0]?.message })
  }

  const { username } = result.data
  const db = useDb()

  // 查找用户
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)

  // 验证：用户不存在，但话术不能那么直接
  if (!user) {
    throw createError({
      statusCode: 401,
      message: '用户名验证失败',
    })
  }

  // 没报错，则返回数据
  return {
    question: user.securityQuestion,
  }
})
