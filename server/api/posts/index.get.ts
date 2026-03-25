import { desc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  // 1. 依然依靠中间件注入的身份
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  const db = useDb()

  // 2. 核心：只查 authorId 等于当前登录 ID 的记录
  const myPosts = await db.select({
    id: posts.id,
    title: posts.title,
    updatedAt: posts.updatedAt, // 列表通常只需要标题和时间
  })
    .from(posts)
    .where(eq(posts.authorId, auth.userId)) // 关键过滤！
    .orderBy(desc(posts.updatedAt)) // 按最后修改时间倒序排列

  return myPosts
})
