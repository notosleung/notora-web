import process from 'node:process'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const updatePostSchema = z.object({
  oldPassword: z.string().min(6, '用户验证失败'),
  newPassword: z.string().min(6, '新密码格式错误'),
})

export default defineEventHandler(async (event) => {
  // 1. 身份校验
  const auth = event.context.auth
  if (!auth) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }

  // 2. 校验并获取要更新的内容
  const result = await readValidatedBody(event, payload => updatePostSchema.safeParse(payload))
  if (!result.success) {
    throw createError({ statusCode: 400, message: '数据格式错误' })
  }
  const { oldPassword, newPassword } = result.data

  // 3.通过auth.userId从数据库拿到user，方便校验密码
  const db = useDb()
  // 查找用户
  const [user] = await db.select().from(users).where(eq(users.id, auth.userId)).limit(1)

  // 4.校验password
  // 验证：用户不存在或密码错误（为了安全，统一报错话术）
  if (!user || !verifyPassword(oldPassword, user.password)) {
    throw createError({
      statusCode: 401,
      message: '服务器校验失败',
    })
  }
  // 旧密码验证通过，给新密码加密，然后update进数据库
  const hashNewPassword = hashPassword(newPassword)
  const updatedRows = await db.update(users).set({ password: hashNewPassword }).where(eq(users.id, auth.userId)).returning()

  // 5. 如果没有更新到任何行，说明用户不存在（但应该不会有这种情况
  if (updatedRows.length === 0) {
    throw createError({ statusCode: 401, message: '身份校验失败，请重新登录' })
  }
  // 6. 都没问题了，那就说明修改成功，这时候需要用户重新登录，服务端这边删除cookie
  deleteCookie(event, 'notora_auth_token', {
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  })
  // 返回204状态码
  return {
    success: true,
    message: '密码修改成功',
  }
})
