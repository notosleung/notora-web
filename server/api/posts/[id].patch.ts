import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

const updatePostSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  // 1. 身份校验
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  // 2. 获取路径中的 ID 参数
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, message: '无效的笔记ID' })
  }

  // 3. 校验并获取要更新的内容
  const result = await readValidatedBody(event, payload => updatePostSchema.safeParse(payload))
  if (!result.success) {
    throw createError({ statusCode: 400, message: '数据格式错误' })
  }

  const db = useDb()

  // 4. 【核心：防止越权】
  // 我们不仅要按 ID 更新，还要确保这条记录的 authorId 确实是当前登录的用户！
  // 这样用户 A 就没法通过猜 ID 来修改用户 B 的笔记。
  const updatedRows = await db
    .update(posts)
    .set({
      ...result.data,
      // 注意：这里不需要手动传 updatedAt，因为我们在 Schema 里设置了 $onUpdate
    })
    .where(
      and(
        eq(posts.id, Number(id)),
        eq(posts.authorId, auth.userId), // 双重保险
      ),
    )
    .returning()

  // 5. 如果没有更新到任何行，说明 ID 不存在或者这篇笔记不属于该用户
  if (updatedRows.length === 0) {
    throw createError({ statusCode: 404, message: '笔记不存在或无权操作' })
  }

  const updatePost = updatedRows[0]
  return {
    id: updatePost?.id,
    createdAt: updatePost?.createdAt,
    updatedAt: updatePost?.updatedAt,
  }
})
