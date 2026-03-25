import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  // 1. 身份校验
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  // 2. 获取 ID
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, message: '无效的 ID' })
  }

  const db = useDb()

  // 3. 查询：依然要带上 authorId 过滤，防止横向越权
  const [post] = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.id, Number(id)),
        eq(posts.authorId, auth.userId),
      ),
    )
    .limit(1)

  // 4. 判空
  if (!post) {
    throw createError({
      statusCode: 404,
      message: '笔记不存在或您没有查看权限',
    })
  }

  return post
})
