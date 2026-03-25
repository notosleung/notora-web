import { z } from 'zod'

// 1. 定义校验规则：标题 2-100 字，内容不能为空
const postSchema = z.object({
  title: z.string().min(1, '多多少少给文章起个标题吧'),
  content: z.string().optional().nullable(),
})

export default defineEventHandler(async (event) => {
  // 2. 权限校验：直接从“托盘”里拿中间件解析好的 ID
  const auth = event.context.auth
  if (!auth) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '身份校验失败，请重新登录',
    })
  }

  // 3. 数据校验：使用 readValidatedBody 结合 Zod
  // 如果前端传的数据不合法，Nuxt 会自动抛出 400 错误并带上 Zod 的错误信息
  const result = await readValidatedBody(event, payload => postSchema.safeParse(payload))

  if (!result.success) {
    throw createError({
      statusCode: 400,
      message: result.error?.issues[0]?.message, // 取出 Zod 定义的友好提示
    })
  }

  const { title, content } = result.data
  const db = useDb()

  try {
    // 4. 执行插入
    // 注意：我们完全不需要传 createdAt 和 updatedAt，
    // 因为你在 schema 里分别设置了 defaultNow 和 $onUpdate
    const [newPost] = await db
      .insert(posts)
      .values({
        authorId: auth.userId, // 使用我们约定的语义化字段
        title,
        content,
      })
      .returning() // 插入后立即返回整条记录（包含生成的 ID 和时间戳）

    // 5. 返回结果
    return {
      id: newPost?.id,
      createdAt: newPost?.createdAt,
      updatedAt: newPost?.updatedAt,
    }
  }
  catch (error) {
    console.error('保存笔记失败:', error)
    throw createError({
      statusCode: 500,
      message: '服务器开小差了，请稍后再试',
    })
  }
})
