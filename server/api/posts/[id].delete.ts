import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  // 1. 身份校验
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  // 2. 获取动态路由参数 id
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, message: '无效的笔记 ID' })
  }

  const db = useDb()

  // 3. 执行删除：必须同时满足 ID 匹配且作者是当前用户
  // 这里的 returning() 依然很有用，可以确认是否真的删除了东西
  const deletedRows = await db
    .delete(posts)
    .where(
      and(
        eq(posts.id, Number(id)),
        eq(posts.authorId, auth.userId),
      ),
    )
    .returning({ deletedId: posts.id })

  // 4. 检查删除结果
  if (deletedRows.length === 0) {
    throw createError({
      statusCode: 404,
      message: '笔记不存在或您没有删除权限',
    })
  }

  // 5. 返回成功响应
  return {
    success: true,
    message: '笔记已成功删除',
    id: deletedRows[0]?.deletedId,
  }
})
