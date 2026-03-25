// server/api/auth/me.get.ts
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  // 直接从 context 拿，因为中间件已经帮你解析好了！
  const auth = event.context.auth

  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  const db = useDb()
  const [user] = await db.select()
    .from(users)
    .where(eq(users.id, auth.userId))
    .limit(1)

  return user
})
